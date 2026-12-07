import assert from "node:assert/strict";

import { POST } from "../app/api/color/route";
import { checkColor, colorChallengeDate, colorView } from "../lib/color/challenge";
import { COLOR_STAGES, colorStage } from "../lib/color/model";

const beforeReset = new Date("2026-12-08T05:59:59.999Z");
const atReset = new Date("2026-12-08T06:00:00.000Z");
assert.equal(colorChallengeDate(beforeReset), "2026-12-07");
assert.equal(colorChallengeDate(atReset), "2026-12-08");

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
assert.equal(COLOR_STAGES, 7);
assert.deepEqual(colorStage(6).controls.map(({ key }) => key), ["hue", "saturation", "lightness"]);

async function call(data: object) {
  return POST(new Request("https://example.com/api/color", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  }));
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
  assert.equal((await call({ action: "start", date, stage: 8 })).status, 400);
  assert.equal((await call({ action: "check", date, stage: 1, guess: { hue: 360, saturation: 60, lightness: 60 } })).status, 400);
}

testRequests().then(() => {
  console.log("Color challenge calendar, stages, scoring, and API checks passed.");
}).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
