const { MongoMemoryServer } = require("mongodb-memory-server-core");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const db = await MongoMemoryServer.create({
    binary: { version: "7.0.24" },
    instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
  });
  process.env.MONGODB_URI = db.getUri("browser_test");
  const { records, client } = await import("../server/db.js");
  const { createApp } = await import("../server/app.js");
  execFileSync(process.execPath, ["server/seed.js"]);
  const server = createApp(records).listen(0, "127.0.0.1");
  try {
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
    });
    try {
      const p = await browser.newPage({
        viewport: { width: 1350, height: 1040 },
      });
      p.setDefaultTimeout(4000);
      p.on("pageerror", (e) => console.error(e));
      await p.goto("http://127.0.0.1:" + server.address().port);
      const hit = (name) => p.getByRole("button", { name }).first().click();
      await p.waitForSelector(".row");
      if (process.env.CAPTURE)
        await p.screenshot({ path: "docs/desk.png", fullPage: true });
      await hit(/Elevated latency/);
      if (process.env.CAPTURE) await p.screenshot({ path: "docs/history.png" });
      await hit("Close");
      await p.setViewportSize({ width: 375, height: 800 });
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= 375),
      );
      await hit("New incident");
      for (const [name, value] of Object.entries({
        title: "Test issue",
        service: "Cache",
        owner: "Alex",
        note: "Observed latency",
      }))
        await p.fill("[name=" + name + "]", value);
      await hit("Create incident");
      await hit(/Test issue/);
      await p.selectOption("[name=status]", "Resolved");
      await p.fill("[name=note]", "Recovered");
      await hit("Save update");
      await p.waitForSelector("dialog", { state: "detached" });
      await p.reload();
      await hit(/Resolved/);
      await p.fill("[type=search]", "cache");
      await p.selectOption('[aria-label="Severity filter"]', "Major");
      assert.equal(await p.locator(".row").count(), 1);
      await hit(/Test issue/);
      await p.getByText("Recovered", { exact: true }).waitFor();
      console.log("Browser workflow passed");
    } finally {
      await browser.close();
    }
  } finally {
    server.close();
    await client.close();
    await db.stop();
  }
})();
