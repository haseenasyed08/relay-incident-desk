// A separate MongoDB process keeps sample records away from the user's database.
import { MongoMemoryServer } from "mongodb-memory-server-core";
const instance = await MongoMemoryServer.create({
  binary: { version: "7.0.24" },
  instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
});
process.env.MONGODB_URI = instance.getUri("relay_demo");
import { spawn } from "node:child_process";
import { once } from "node:events";
try {
  const seed = spawn(process.execPath, ["server/seed.js"], {
    stdio: "inherit",
  });
  const [code] = await once(seed, "exit");
  if (code !== 0) throw new Error("Demo seed failed");
  const app = spawn(process.execPath, ["server/start.js"], {
    stdio: "inherit",
  });
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => app.kill(signal));
  const [exitCode] = await once(app, "exit");
  process.exitCode = exitCode ?? 0;
} finally {
  await instance.stop();
}
