import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { once } from "node:events";

// Exercise the built project path in an isolated browser context with no live saves.
const server = createServer(async (req, res) => {
  const path =
    req.url === "/baerburg/"
      ? "index.html"
      : req.url.slice("/baerburg/".length);
  if (!/^assets\/[\w.-]+\.(js|css)$|^index\.html$/.test(path))
    return res.writeHead(404).end();
  try {
    const data = await readFile(new URL("../dist/" + path, import.meta.url));
    res.setHeader(
      "content-type",
      {
        ".js": "text/javascript",
        ".css": "text/css",
        ".html": "text/html; charset=utf-8",
      }[extname(path)],
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  });
  for (const width of [1280, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(5000);
    // Keep the political starting distribution reproducible in the browser fixture.
    await page.addInitScript(() => {
      crypto.getRandomValues = (array) => array.fill(5042);
    });
    await page.goto("http://127.0.0.1:" + server.address().port + "/baerburg/");
    const click = async (name) => {
      await page.getByRole("button", { name, exact: true }).click();
      assert.deepEqual(errors, []);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
    };
    const city = () =>
      page.evaluate(() => JSON.parse(localStorage.baerburg).city);
    const finish = async () => {
      if (await page.getByText("Auf die Tagesordnung", { exact: true }).count())
        await click("Auf die Tagesordnung");
      await click("Ratssitzung starten");
      const a = (await city()).desk.agenda;
      for (let i = 0; i < a.length; i++) {
        await click("Gemeinwohl");
        await page.reload();
        await page.getByText("Jetzt abstimmen").waitFor();
        assert.deepEqual((await city()).desk.session.arguments, [1]);
        await click("Kompromiss");
        await click("Jetzt abstimmen");
        await click("Weiter");
      }
      await click("Runde abschließen");
    };
    await page.getByLabel("Dein Name").fill("Kim Beispiel");
    await click("Amtszeit beginnen");
    assert.equal((await city()).mayor.name, "Kim Beispiel");
    await page.locator(".ring path").first().click();
    await click("Gibt es Verdachtsmomente?");
    await click("Gespräch abschließen");
    assert.equal((await city()).trust[0], 51);
    assert.equal(await page.locator(".cards button").count(), 9);
    await page.reload();
    await page.locator(".ring").waitFor();
    assert.equal((await city()).mayor.name, "Kim Beispiel");
    await click("Rat");
    await page.getByLabel("Jahresgebühr").selectOption("3");
    await page.getByLabel("Verhandlung").selectOption("1");
    await finish();
    assert.equal((await city()).fee, 4500);
    await click("Rat");
    await page.locator(".project").first().click();
    await page.getByLabel("EU ·").check();
    await finish();
    assert((await city()).works[0].grant > 0);
    await click("Personal");
    await page.locator(".project").first().click();
    await finish();
    assert.equal((await city()).staff.length, 1);
    await page.reload();
    for (const name of [
      "Lage",
      "Rat",
      "Personal",
      "Politik",
      "Krisen",
      "Presse",
      "Politik",
    ])
      await click(name);
    await page.getByLabel("Vorzeitige").selectOption("0");
    await finish();
    assert((await city()).interim);
    for (let i = 0; i < 14 && (await city()).interim; i++) await finish();
    assert(!(await city()).interim);
    await click("Neustart");
    await click("1.000");
    await click("Neu starten");
    assert.equal((await city()).size, 1000);
    await page.evaluate(
      () =>
        (localStorage.baerburg = JSON.stringify({
          version: 1,
          city: {
            size: 5000,
            population: 4900,
            open: 2,
            date: "2028-04-01",
            cash: 10000,
            debt: 400000000,
            remainder: 0,
          },
        })),
    );
    await page.reload();
    await click("Personal");
    await finish();
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.baerburg).version),
      3,
    );
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width, "px OK");
  }
} finally {
  await browser?.close();
  server.close();
}
