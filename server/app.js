import express from "express";
import { ObjectId } from "mongodb";
import { check, clean, incident, statuses } from "./domain.js";

export function createApp(collection) {
  const app = express();
  app.disable("x-powered-by");
  app.use("/api", express.json({ limit: "12kb" }), (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (["POST", "PATCH"].includes(req.method)) {
      check(req.is("application/json"), "Send JSON.", 415);
      check(req.body && !Array.isArray(req.body), "Expected an object.");
    }
    next();
  });
  app.get("/api/incidents", async (req, res) => {
    res.json(
      await collection.find().sort({ updatedAt: -1, _id: -1 }).toArray(),
    );
  });
  app.post("/api/incidents", async (req, res) => {
    const item = incident(req.body);
    await collection.insertOne(item);
    res.status(201).json(item);
  });
  app.patch("/api/incidents/:id", async (req, res) => {
    check(ObjectId.isValid(req.params.id), "Invalid incident ID.");
    const _id = new ObjectId(req.params.id);
    const { status, version } = req.body;
    check(statuses.includes(status), "Invalid status.");
    check(Number.isSafeInteger(version) && version >= 0, "Invalid version.");
    const note = clean(req.body.note, "Update", 600);
    const owner = clean(req.body.owner, "Owner", 40);
    const at = new Date();
    // A stale tab cannot overwrite a later handoff or append a misleading event.
    const item = await collection.findOneAndUpdate(
      { _id, version },
      {
        $set: { status, owner, updatedAt: at },
        $inc: { version: 1 },
        $push: { events: { note, status, owner, at } },
      },
      { returnDocument: "after" },
    );
    if (!item) {
      check(
        await collection.findOne({ _id }, { projection: { _id: 1 } }),
        "Incident not found.",
        404,
      );
      check(
        false,
        "Another update was saved. Copy your note, close and refresh before retrying.",
        409,
      );
    }
    res.json(item);
  });
  app.use("/api", (req, res) =>
    res.status(404).json({ error: "Unknown API route." }),
  );
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    const code = [400, 404, 409, 413, 415].includes(err.status)
      ? err.status
      : 500;
    const error =
      code === 500
        ? "Database unavailable. Retry shortly."
        : code === 413
          ? "Request too large."
          : err.type === "entity.parse.failed"
            ? "Malformed JSON."
            : err.message;
    res.status(code).json({ error });
  });
  return app;
}
