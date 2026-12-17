import { client, records } from "./db.js";
import { createApp } from "./app.js";
try {
  await client.connect();
  await records.createIndex({ updatedAt: -1, _id: -1 });
  const server = createApp(records).listen(3000, "127.0.0.1", () =>
    console.log("Relay listening at http://127.0.0.1:3000"),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close(() => client.close()));
} catch {
  console.error(
    "Could not initialize MongoDB. Check MONGODB_URI, database permissions and connectivity.",
  );
  await client.close();
  process.exitCode = 1;
}
