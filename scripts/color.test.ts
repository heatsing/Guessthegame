import assert from "node:assert/strict";
import { createHash } from "node:crypto";

import { POST } from "../app/api/color/route";
import { checkColor, colorChallengeDate, colorView } from "../lib/color/challenge";
import { COLOR_STAGES, colorStage } from "../lib/color/model";
import { dailyDate, nextBeijingReset } from "../lib/daily";

const beforeReset = new Date("2026-12-07T15:59:59.999Z");
const atReset = new Date("2026-12-07T16:00:00.000Z");
for (const slug of ["guess-the-movie", "guess-the-book", "guess-the-word", "yes-or-no"]) {
  assert.equal(dailyDate(beforeReset, slug), "2026-12-07");
  assert.equal(dailyDate(atReset, slug), "2026-12-08");
  assert.equal(dailyDate(new Date("2026-12-31T16:00:00Z"), slug), "2027-01-01");
}
for (const slug of ["guess-the-size", "guess-the-plant"]) {
  assert.equal(dailyDate(atReset, slug), "2026-12-07");
  assert.equal(dailyDate(new Date("2026-12-08T05:59:59.999Z"), slug), "2026-12-07");
  assert.equal(dailyDate(new Date("2026-12-08T06:00:00.000Z"), slug), "2026-12-08");
}
assert.equal(colorChallengeDate(beforeReset), "2026-12-07");
assert.equal(colorChallengeDate(atReset), "2026-12-08");

assert.equal(nextBeijingReset("2026-12-07"), atReset.getTime());
assert.equal(nextBeijingReset("2026-12-31"), Date.parse("2027-01-01T00:00:00+08:00"));

const day = colorChallengeDate(atReset);
const palette = new Set<number>();
for (let stage = 1; stage <= COLOR_STAGES; ++stage) {
  const { leaf, initial } = colorView(day, stage);
  const { controls } = colorStage(stage);
  assert.deepEqual(colorView(day, stage), { leaf, initial });
  assert.notDeepEqual(colorView("2026-12-09", stage).leaf, leaf);
  assert.equal(checkColor(day, stage, leaf).score, 100);
  palette.add(leaf.hue);

  const [{ key, max }] = controls;
  const mismatch = leaf[key] > max / 2 ? 0 : max;
  assert.ok(checkColor(day, stage, { ...leaf, [key]: mismatch }).score < 100);
  for (const channel of ["hue", "saturation", "lightness"] as const) {
    if (!controls.some((control) => control.key === channel)) {
      assert.equal(initial[channel], leaf[channel]);
      assert.equal(checkColor(day, stage, { ...leaf, [channel]: 0 }).score, 100);
    }
  }
}
assert.equal(palette.size, COLOR_STAGES);
assert.equal(COLOR_STAGES, 4);
assert.deepEqual(colorStage(4).controls.map(({ key }) => key), ["hue", "saturation"]);

async function call(data: object) {
  return POST(new Request("https://example.com/api/color", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }));
}

// Give OpenNext an isolated D1 binding. No Wrangler session or remote reads.
const releases = new Map<string, string | null>();
const database = {
  prepare(sql: string) {
    return {
      async first() {
        assert.match(sql, /sqlite_master/);
        return releases.size > 0 ? { present: 1 } : null;
      },
      bind(date: string) {
        return {
          async first() {
            return releases.has(date) ? { color_hash: releases.get(date) } : null;
          },
        };
      },
    };
  },
};

function paletteHash(date: string) {
  const targets = Array.from({ length: COLOR_STAGES }, (_, i) => colorView(date, i + 1).leaf);
  return createHash("sha256").update(JSON.stringify(targets)).digest("hex");
}

async function testRequests() {
  const date = colorChallengeDate();
  const start = await call({ action: "start", date, stage: 1 });
  assert.equal(start.status, 200);
  assert.equal(start.headers.get("Cache-Control"), "private, no-store");
  const view = await start.json();
  assert.deepEqual(view, colorView(date, 1));

  const result = await call({ action: "check", date, stage: 1, guess: view.leaf });
  assert.equal(result.status, 200);
  assert.deepEqual(await result.json(), { leaf: view.leaf, score: 100 });

  for (const action of ["start", "check"]) {
    const sliders = action === "check" ? { guess: view.leaf } : {};
    const future = await call({ action, date: "2099-01-01", stage: 1, ...sliders });
    assert.equal(future.status, 409);
    assert.deepEqual(Object.keys(await future.json()), ["message"]);
  }
  assert.equal((await call({ action: "start", date, stage: 5 })).status, 400);
  assert.equal((await call({ action: "check", date, stage: 1, guess: { hue: 360, saturation: 60, lightness: 60 } })).status, 400);

  const past = "2000-01-01";
  assert.equal((await call({ action: "start", date: past, stage: 1 })).status, 409);
  releases.set(past, paletteHash(past));
  assert.equal((await call({ action: "start", date, stage: 1 })).status, 200);
  for (const day of [past, date]) {
    releases.set(day, paletteHash(day));
    const start = await call({ action: "start", date: day, stage: 1 });
    assert.equal(start.status, 200);
    const { leaf } = await start.json();
    const check = { action: "check", date: day, stage: 1, guess: leaf };
    assert.equal((await (await call(check)).json()).score, 100);
    for (const hash of [null, "invalid"]) {
      releases.set(day, hash);
      for (const body of [{ action: "start", date: day, stage: 1 }, check]) {
        const blocked = await call(body);
        assert.equal(blocked.status, 409);
        assert.deepEqual(Object.keys(await blocked.json()), ["message"]);
      }
    }
  }
}

const context = Symbol.for("__cloudflare-context__");
const previous = Reflect.get(globalThis, context);
Reflect.set(globalThis, context, { env: { PLAY_DB: database } });
testRequests().finally(() => {
  if (previous === undefined) Reflect.deleteProperty(globalThis, context);
  else Reflect.set(globalThis, context, previous);
}).then(() => {
  console.log("Color challenge calendar, stages, scoring, and API checks passed.");
}).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
