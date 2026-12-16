import { createHash, randomBytes } from "node:crypto";
import { readFile, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

import { dailyDate } from "../lib/daily";
import { validateEdition } from "./daily-validation";

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

async function privatePath(file: string, create = false) {
  const repo = await realpath(fileURLToPath(new URL("../", import.meta.url)));
  const path = create ? join(await realpath(dirname(file)), basename(file)) : await realpath(file);
  const rel = relative(repo, path);
  if (!isAbsolute(rel) && !rel.startsWith(".." + sep)) throw new Error();
  return path;
}

let step = "arguments";
async function main() {
  const [day, candidate, reviewFile, destination, ...extra] = process.argv.slice(2);
  if (!candidate || !reviewFile || !destination || extra.length) throw new Error();
  if (z.string().date().parse(day) > dailyDate()) throw new Error();

  step = "private files";
  const output = await privatePath(destination, true);
  const csv = await readFile(await privatePath(candidate), "utf8");
  const review: unknown = JSON.parse(await readFile(await privatePath(reviewFile), "utf8"));
  step = "edition validation";
  const { date, rows, colorHash, catalogVersion } = validateEdition(csv, review);
  if (day !== date) throw new Error();
  const slots = rows.map(({ id, slot, revision, contentHash }) => ({ id, slot, revision, contentHash }));
  const digest = sha256(JSON.stringify({ date, colorHash, slots }));
  const nonce = randomBytes(32).toString("hex");
  const payload = JSON.stringify({ nonce, csv, review });
  step = "payload size";
  if (Buffer.byteLength(payload) > 90_000) throw new Error();
  step = "exclusive private write";
  await writeFile(output, payload, { flag: "wx", mode: 0o600 });
  return {
    date, payloadSha256: sha256(payload), digest, colorHash, catalogVersion, count: rows.length,
    itemsSha256: sha256(JSON.stringify(rows)), reviewSha256: sha256(JSON.stringify(review)),
  };
}

main().then(result => console.log(JSON.stringify(result))).catch(() => {
  console.error("Daily pack stopped at " + step);
  process.exitCode = 1;
});
