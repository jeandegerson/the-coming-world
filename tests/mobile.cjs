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
    let errors = [],
      fail = false;
    const assert = require("node:assert/strict");
    p.on("pageerror", (e) => errors.push(e.message));
    let state = {
      id: "dd4aae77",
      x: 2.7,
      z: 6.6,
      yaw: 0,
      hand: null,
      rev: 0,
      bag: ["cheese", "apples", "bread", "ale"].map((sku) => ({
        id: sku,
        sku,
        remaining: sku === "ale" ? 180000 : 40000,
      })),
      stock: [],
      floor: [],
    };
    await p.route("**/*.supabase.co/**", (r) => {
      let { op, target } = r.request().postDataJSON();
      if (op === "buy") {
        assert(state.stock.includes(target));
        state.stock = [];
        state.bag.push({ sku: "ale", id: target, remaining: 180000 });
      }
      if (op === "drop") {
        state.floor = [
          { ...state.bag.find((i) => i.id === target), x: 2.7, z: 7.22 },
        ];
        state.hand = null;
        state.bag = state.bag.filter((i) => i.id !== target);
      }
      if (op === "pickup") {
        state.bag.push(...state.floor);
        state.floor = [];
        state.hand = target;
      }
      if (op === "hold") state.hand = target;
      if (op === "start") state.started = Date.now();
      if (op === "stop") {
        state.bag.find((i) => i.id === target).remaining -=
          Date.now() - state.started;
        state.started = null;
      }
      if (op === "stow") state.hand = null;
      return r.fulfill({
        json: { ...state, now: Date.now() },
        headers: { "access-control-allow-origin": "*" },
      });
    });
    // Answer Supabase Phoenix join frames and binary broadcasts locally.
    await p.routeWebSocket("**/*", (ws) =>
      ws.onMessage((raw) => {
        let join, ref, topic, event;
        if (typeof raw === "string")
          [join, ref, topic, event] = JSON.parse(raw);
        else {
          let off = 7;
          [join, ref, topic, event] = [1, 2, 3, 4].map((i) =>
            raw.subarray(off, (off += raw[i])).toString(),
          );
        }

        const status = event === "say" && fail ? "error" : "ok";
        setTimeout(
          () =>
            ws.send(
              JSON.stringify([
                join,
                ref,
                topic,
                "phx_reply",
                { status, response: {} },
              ]),
            ),
          event === "say" ? 300 : 0,
        );
      }),
    );
    const build = "12345678".repeat(5);
    await p.route("http://localhost:8040/**", (r) => {
      let url = new URL(r.request().url());
      if (url.pathname === "/release.txt") return r.fulfill({ body: build });
      if (url.pathname.endsWith(".js") || url.pathname.endsWith(".css"))
        assert.equal(url.searchParams.get("v"), build);
      return r.fulfill({
        path: process.cwd() + "/" + (url.pathname.slice(1) || "index.html"),
      });
    });
    await p.addInitScript(() => {
      Object.defineProperty(navigator, "userAgent", { value: "iPhone Safari" });
      for (const key of ["fullscreenEnabled", "webkitFullscreenEnabled"])
        Object.defineProperty(document, key, { value: false });
    });
    await p.goto("http://localhost:8040/");
    p.setDefaultTimeout(15000);
    await p.waitForSelector("#enter:enabled");

    await p.tap("#screenMode");
    await p.tap("#screenHelp button");
    const version =
      "v. " + require("fs").readFileSync("version.txt", "utf8").trim();
    await p.waitForFunction(
      (v) => document.querySelector("#release").textContent === v,
      version,
    );
    await p.tap("#enter");
    await p.waitForSelector("#bag");
    for (const [width, height] of [
      [844, 390],
      [820, 1180],
      [1180, 820],
      [320, 568],
      [390, 760],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForFunction(
        ([w, h]) => {
          const canvas = document.querySelector("#view");
          return (
            canvas.clientWidth === w &&
            canvas.clientHeight === h &&
            Math.abs(canvas.width / canvas.height - w / h) < 0.02
          );
        },
        [width, height],
      );
      assert(
        await p.evaluate((v) => {
          const box = (id) =>
            document.querySelector("#" + id).getBoundingClientRect();
          const chat = box("chat"),
            bag = box("bag");
          return (
            chat.left < 60 &&
            innerHeight - chat.bottom < 50 &&
            bag.left === chat.left &&
            bag.bottom < chat.top &&
            box("release").left > chat.right &&
            document.querySelector("#release").textContent === v
          );
        }, version),
      );
      console.log("layout", width, height);
    }
    await p.evaluate(() => {
      const canvas = document.querySelector("#view"),
        ring = document.querySelector("#stick");
      function fire(type, id, x, target = canvas) {
        target.dispatchEvent(
          new PointerEvent(type, {
            pointerId: id,
            pointerType: "touch",
            isPrimary: id === 11,
            clientX: x,
            clientY: 250,
            bubbles: true,
          }),
        );
      }
      function drag() {
        fire("pointerdown", 11, 65);
        fire("pointermove", 11, 125);
        if (ring.hidden) throw Error("stick missing");
      }
      for (const event of [
        "pointerup",
        "pointercancel",
        "lostpointercapture",
      ]) {
        drag();
        fire("pointerdown", 12, 330);
        fire("pointercancel", 12, 330);
        if (ring.hidden) throw Error("second finger interrupted walking");
        fire(event, 11, 125, document.body);
        if (!ring.hidden || ring.firstChild.style.transform) throw Error(event);
      }
      for (const event of [
        "orientationchange",
        "blur",
        "touchend",
        "touchcancel",
      ]) {
        drag();
        const e = new Event(event);
        Object.defineProperty(e, "touches", { value: [] });
        window.dispatchEvent(e);
        if (!ring.hidden) throw Error(event);
      }
    });
    console.log("stick reset");

    await p.tap("#message");
    await p.keyboard.type("hello");
    await p.tap("#chat button");
    await p.waitForSelector(".bubble");
    console.log("sent", await p.innerText("#lines"));
    await p.fill("#message", "again");
    await p.press("#message", "Enter");
    await p.waitForFunction(() =>
      document.querySelector("#lines").textContent.includes("again"),
    );
    fail = true;
    await p.fill("#message", "retry");
    await p.tap("#chat button");
    await p.waitForSelector("#note:visible");
    assert.equal(await p.inputValue("#message"), "retry");
    console.log("draft kept", await p.innerText("#note"));
    await p.tap("#bag");
    await p.waitForSelector("#items button");
    await p.evaluate(() => {
      window.first = document.querySelector("#items button");
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await p.waitForTimeout(700);
    assert(
      await p.evaluate(
        () => window.first === document.querySelector("#items button"),
      ),
    );
    await p.tap("#items button");
    await p.getByText("Drop", { exact: true }).tap();
    await p.waitForFunction(
      () => !document.querySelector("#actions").textContent,
    );
    const tapWorld = async (x, y, z) => {
      const point = await p.evaluate(
        ([x, y, z]) => {
          const B = BABYLON,
            s = B.EngineStore.LastCreatedScene;
          return B.Vector3.Project(
            new B.Vector3(x, y, z),
            B.Matrix.IdentityReadOnly,
            s.getTransformMatrix(),
            new B.Viewport(0, 0, innerWidth, innerHeight),
          ).asArray();
        },
        [x, y, z],
      );
      console.log("tap", point);
      await p.touchscreen.tap(point[0], point[1]);
    };
    await tapWorld(2.7, 0.087, 7.22);
    await p.getByText("Pick up Cheese").tap();
    await p.getByText("Stow", { exact: true }).tap();
    await p.waitForFunction(
      () => !document.querySelector("#actions").textContent,
    );
    await tapWorld(3.86, 0.48, 8.65);
    await p.getByText("Sit down").tap();
    await p.waitForTimeout(900);
    await p.getByText("Stand", { exact: true }).tap();
    console.log("pickup, sit and stand passed");
    await p.setViewportSize({ width: 760, height: 344 });
    await p.waitForFunction(() => {
      const rect = document.querySelector("#view").getBoundingClientRect();
      return rect.width === 760 && rect.height === 344;
    });
    await p.tap("#bag");
    await p.locator("#items button").last().tap();
    await p.getByText("Eat", { exact: true }).tap();
    await p.getByText("Stop eating").tap();
    await p.getByText("Stow", { exact: true }).tap();
    assert.deepEqual(errors, []);
    console.log("landscape passed");
    await p.setViewportSize({ width: 390, height: 760 });
    state = {
      ...state,
      x: 6.5,
      z: 13.4,
      bag: [],
      stock: ["ale-2"],
      hand: null,
    };
    await p.reload();
    await p.tap("#enter:enabled");
    await p.waitForTimeout(900);
    await tapWorld(6.28, 0.865, 15.27);
    await p.getByText("Buy Ale", { exact: false }).tap();
    await p.waitForFunction(
      () => !document.querySelector("#actions").textContent,
    );
    await p.tap("#bag");
    await p.tap("#items button");
    await p.getByText("Drink", { exact: true }).tap();
    await p.getByText("Stop drinking").tap();
    await p.getByText("Stow", { exact: true }).tap();
    assert.equal(state.stock.length, 0);
    assert.deepEqual(errors, []);
    console.log("inn purchase and drinking passed");
    const arrive = async (x, z, yaw) => {
      // Let the movement checkpoint finish before replacing this mock session.
      await p.waitForTimeout(2400);
      state = { ...state, x, z, yaw, hand: null };
      await p.reload();
      await p.tap("#enter:enabled");
      await p.waitForSelector("#bag");
      await p.waitForTimeout(750);
    };
    const walkUntil = async (key, axis, limit, direction = 1) => {
      await p.keyboard.down(key);
      try {
        await p.waitForFunction(
          ([axis, limit, direction]) => {
            const root =
              BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName(
                "Traveler",
              );
            return (root.position[axis] - limit) * direction >= 0;
          },
          [axis, limit, direction],
          { timeout: 22000 },
        );
      } finally {
        await p.keyboard.up(key);
      }
    };
    await p.setViewportSize({ width: 780, height: 360 });
    await arrive(-21.34, 10, 0);
    await walkUntil("w", "z", 18);
    const height = () =>
      p.evaluate(
        () =>
          BABYLON.EngineStore.LastCreatedScene.getTransformNodeByName(
            "Traveler",
          ).position.y,
      );
    assert.equal(await height(), 2.525);
    await walkUntil("s", "z", 10.5, -1);
    assert.equal(await height(), 0);
    console.log("gallery ascent and descent passed");
    await arrive(-18.34, 39.95, 0);
    await tapWorld(-18.34, 0.435, 41.77);
    await p.getByText("Sit down").tap();
    await p.waitForTimeout(800);
    await p.getByText("Stand", { exact: true }).tap();
    await arrive(-11.1, 37.5, Math.PI / 2);
    await walkUntil("w", "x", -3.1);
    assert.deepEqual(errors, []);
    console.log("orchard bench and return to main street passed");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
