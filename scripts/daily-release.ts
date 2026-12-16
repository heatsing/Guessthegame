import { readFile, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

import { verifiedProduction } from "./daily-d1";
import { inventory, publish, status } from "./daily-publisher";
import { validateCandidates, validateEdition } from "./daily-validation";

// Only run from an authorized private runner. Never use build artifacts,
// repository files, or a web endpoint as the transport for private data.
async function privatePath(file: string, create = false) {
  const repo = await realpath(fileURLToPath(new URL("../", import.meta.url)));
  const path = create ? join(await realpath(dirname(file)), basename(file)) : await realpath(file);
  const rel = relative(repo, path);
  if (!isAbsolute(rel) && !rel.startsWith(".." + sep)) throw new Error("Use private storage");
  return path;
}

let step = "arguments";
async function main() {
  const [action, first, candidate, reviewFile, stageToken, ...extra] = process.argv.slice(2);
  if (extra.length || !first) throw new Error();
  if (action === "inventory" && !candidate) {
    step = "binding check";
    const query = await verifiedProduction();
    step = "private inventory";
    const snapshot = await inventory(query);
    await writeFile(await privatePath(first, true), JSON.stringify(snapshot), { flag: "wx", mode: 0o600 });
    return { catalogVersion: snapshot.catalogVersion, rows: snapshot.rows.length };
  }
  const date = z.string().date().parse(first);
  if (action === "status" && !candidate) {
    step = "binding check";
    const query = await verifiedProduction();
    step = "receipt lookup";
    return status(query, date);
  }
  if (!["validate", "publish"].includes(action) || !candidate ||
      (action === "publish" && !reviewFile) || (action === "validate" && stageToken)) throw new Error();
  if (stageToken) z.string().regex(/^[a-f0-9]{64}$/).parse(stageToken);
  step = "private input";
  const csv = await readFile(await privatePath(candidate), "utf8");
  const review = reviewFile ? JSON.parse(await readFile(await privatePath(reviewFile), "utf8")) : undefined;
  step = "candidate or review validation";
  const edition = reviewFile ? validateEdition(csv, review) : validateCandidates(csv);
  if (date !== edition.date) throw new Error();
  if (action === "validate") return {
    date, candidates: edition.rows.length, colorHash: edition.colorHash, reviewChecked: !!reviewFile,
  };
  step = "binding check";
  const query = await verifiedProduction();
  step = "publication or receipt verification; read status before retrying";
  return publish(query, date, csv, review, stageToken);
}

main().then(result => console.log(JSON.stringify(result))).catch(() => {
  console.error("Daily release stopped at " + step);
  process.exitCode = 1;
});
