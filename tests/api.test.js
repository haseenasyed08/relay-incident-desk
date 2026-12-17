import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient } from "mongodb";
import { createApp } from "../server/app.js";
let db, client, records, server, url;
before(async () => {
  db = await MongoMemoryServer.create({
    binary: { version: "7.0.24" },
    instance: { args: ["--nounixsocket"] },
  });
  client = new MongoClient(db.getUri());
  records = client.db("relay_test").collection("incidents");
  server = createApp(records).listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  url = "http://127.0.0.1:" + server.address().port + "/api/incidents";
});
after(async () => {
  server?.close();
  await client?.close();
  await db?.stop();
});
const report = {
  title: " Slow requests ",
  service: "Search",
  severity: "Major",
  owner: "A",
  note: "Latency doubled",
};
const update = {
  owner: "B",
  note: "Rollback complete",
  version: 0,
  status: "Monitoring",
};
async function send(body, id = "") {
  const response = await fetch(url + (id ? "/" + id : ""), {
    method: id ? "PATCH" : "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return [response.status, await response.json()];
}
test("create, reassign, resolve, reopen and verify persisted history", async () => {
  const [code, item] = await send({ ...report, status: "Resolved" });
  assert.equal(code, 201);
  assert.equal(item.title, "Slow requests");
  assert.equal(item.status, "Investigating");
  for (const [version, status] of [
    "Monitoring",
    "Resolved",
    "Investigating",
  ].entries()) {
    const [result] = await send({ ...update, version, status }, item._id);
    assert.equal(result, 200);
  }
  const [saved] = await (await fetch(url)).json();
  assert.equal(saved.owner, "B");
  assert.equal(saved.version, 3);
  assert.deepEqual(
    saved.events.map((e) => e.status),
    ["Investigating", "Monitoring", "Resolved", "Investigating"],
  );
  assert.equal(saved.events[0].owner, "A");
});
test("invalid fields cannot create records", async () => {
  const count = await records.countDocuments();
  for (const fields of [
    { note: " " },
    { service: { $gt: 0 } },
    { title: "a" },
    { severity: "urgent" },
    { owner: "x".repeat(41) },
  ]) {
    assert.equal((await send({ ...report, ...fields }))[0], 400);
  }
  assert.equal(await records.countDocuments(), count);
});
test("bad IDs, absent records and invalid updates", async () => {
  assert.equal((await send(update, "oops"))[0], 400);
  assert.equal((await send(update, "0".repeat(24)))[0], 404);
  const [, item] = await send(report);
  for (const fields of [{ status: "Unknown" }, { version: -1 }, { note: "" }])
    assert.equal((await send({ ...update, ...fields }, item._id))[0], 400);
});
test("concurrent writers produce one stored update and one conflict", async () => {
  const [, item] = await send(report);
  const responses = await Promise.all(
    ["B", "C"].map((owner) => send({ ...update, owner }, item._id)),
  );
  assert.deepEqual(responses.map((r) => r[0]).sort(), [200, 409]);
  const saved = await records.findOne({ version: 1 });
  assert.equal(saved.events.length, 2);
  assert.equal(saved.owner, responses.find((r) => r[0] === 200)[1].owner);
});
test("malformed JSON and oversized requests give safe errors", async () => {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, "Malformed JSON.");
  assert.equal((await send({ note: "a".repeat(14000) }))[0], 413);
});
