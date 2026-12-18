const { webkit } = require("playwright");
(async () => {
  let b = await webkit.launch();
  try {
    let p = await b.newPage({
      viewport: { width: 390, height: 760 },
      hasTouch: true,
      isMobile: true,
    });
    p.on("pageerror", (e) => console.log(e.stack));
    p.on("console", (e) => {
      if (e.type() !== "log") console.log(e.text().slice(0, 400));
    });
    await p.route("https://cdn.jsdelivr.net/npm/**", (r) =>
      r.fulfill({
        path:
          "" +
          process.cwd() +
          "/node_modules/" +
          r
            .request()
            .url()
            .split("/npm/")[1]
            .replace(/@[0-9.]+\//, "/"),
      }),
    );
    await p.setViewportSize({ width: 844, height: 390 });
    const assert = require("node:assert/strict");
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    await p.route("http://localhost:8040/**", (r) => {
      const u = new URL(r.request().url());
      return r.fulfill({
        path: process.cwd() + "/" + (u.pathname.slice(1) || "index.html"),
      });
    });
    p.setDefaultTimeout(18000);
    await p.goto("http://localhost:8040/?editor");
    await p.waitForSelector("#tool");
    await p.waitForTimeout(1100);

    const state = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("tcw.atlas.1")).plan);
    let n = (await state()).objects.length;
    console.log("objects", n);
    await p.selectOption("#tool", "Place");
    await p.touchscreen.tap(535, 212);
    assert.equal((await state()).objects.length, n + 1);
    await p.tap("#rotate");
    await p.tap("#copy");
    await p.tap("#undo");
    assert.equal((await state()).objects.length, n + 1);
    await p.selectOption("#tool", "River");
    await p.mouse.move(352, 160);
    await p.mouse.down();
    await p.mouse.move(400, 270, { steps: 6 });
    await p.mouse.up();
    await p.selectOption("#tool", "Raise");
    await p.touchscreen.tap(320, 180);
    assert.equal((await state()).strokes.length, 2);

    await p.tap("#walk");
    await p.waitForTimeout(550);
    await p.tap("#walk");
    await p.reload();
    await p.waitForSelector("#tool");
    assert.equal((await state()).strokes.length, 2);
    console.log("passed", errors.slice(0, 3));
    assert.equal(errors.length, 0);
  } finally {
    await b.close();
  }
})();
