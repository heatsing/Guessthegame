import { createHash } from "node:crypto";
import { validateEdition } from "../scripts/daily-validation";
import { dailyDate } from "./daily";
import type { PlayDatabase } from "./play/store";

const origin = "https://guessthegame.net";
const form = `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Daily edition import</title><h1>Daily edition import</h1>
<p>Only a file with an active one-time database permit can be published.</p>
<form method="post" enctype="multipart/form-data" action="/ops/daily-ingest">
<label>Authorized edition <input type="file" name="edition" accept=".json" required></label>
<button type="submit">Publish edition</button></form>
<p><a href="/ops/daily-ingest?batch">Import a history bundle</a></p></html>`;

function respond(status: number, body = "Import unavailable", html = false) {
  return new Response(body, { status, headers: {
    "Cache-Control": "private, no-store",
    "Content-Type": (html ? "text/html" : "text/plain") + "; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    "Referrer-Policy": "same-origin",
    "X-Robots-Tag": "noindex, nofollow",
    "X-Content-Type-Options": "nosniff",
  } });
}

// A bundle stays in the operator's tab. Each request still needs its own D1
// permit for the exact bytes and current catalog. No automatic send or retry.
const batchScript = String.raw`
(() => {
  const file = document.getElementById("bundle");
  const send = document.getElementById("publish");
  const next = document.getElementById("next");
  const result = document.getElementById("result");
  const progress = document.getElementById("progress");
  const encode = new TextEncoder();
  let queue = [];
  let index = 0;
  let busy = false;

  function render() {
    progress.textContent = index + " of " + queue.length + " confirmed";
    const item = queue[index];
    next.textContent = item ? item.day + " / catalog " + item.version + " / SHA-256 " + item.hash : "Complete";
    send.textContent = item ? "Publish " + item.day : "Done";
    send.disabled = !item;
    file.disabled = !!item;
  }

  file.addEventListener("change", async () => {
    if (busy || queue[index]) return;
    const input = file.files[0];
    if (!input) return;
    busy = true;
    file.disabled = true;
    send.disabled = true;
    queue = [];
    index = 0;
    progress.textContent = "Checking bundle…";
    next.textContent = result.textContent = "";
    try {
      if (input.size > 3200000) throw Error();
      const entries = JSON.parse(await input.text());
      if (!Array.isArray(entries) || !entries.length || entries.length > 31) throw Error();
      const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
      const items = [];
      for (const raw of entries) {
        if (typeof raw !== "string") throw Error();
        const bytes = encode.encode(raw);
        if (!bytes.length || bytes.length > 90000) throw Error();
        const payload = JSON.parse(raw);
        const { date: day, catalogVersion: version, rows, status, deduplication } = payload.review;
        const prev = items[items.length - 1];
        if (typeof day !== "string" || !/^\d{4}-\d\d-\d\d$/.test(day) || day >= today ||
            new Date(day).toISOString().slice(0, 10) !== day ||
            !Number.isSafeInteger(version) || version < 0 ||
            (prev && (day >= prev.day || version !== prev.version + 56)) ||
            typeof payload.csv !== "string" || !payload.csv.trim() ||
            typeof payload.nonce !== "string" || !/^[a-f0-9]{64}$/.test(payload.nonce) ||
            status !== "queued" || deduplication !== "passed" ||
            !Array.isArray(rows) || rows.length !== 28 || rows.some(r => r.status !== "passed")) throw Error();
        const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
        const hash = Array.from(digest, n => n.toString(16).padStart(2, "0")).join("");
        items.push({ day, version, hash, bytes });
      }
      queue = items;
      render();
    } catch {
      progress.textContent = "Invalid history bundle. No edition sent.";
      file.disabled = false;
    } finally {
      file.value = "";
      busy = false;
    }
  });

  send.addEventListener("click", async () => {
    const item = queue[index];
    if (busy || send.disabled || !item) return;
    busy = true;
    send.disabled = true;
    result.textContent = "Checking " + item.day;
    try {
      const data = new FormData();
      data.set("edition", new Blob([item.bytes], {type:"application/json"}), "edition-" + item.day + ".json");
      const response = await fetch("/ops/daily-ingest", {
        method: "POST", body: data, credentials: "omit", redirect: "error", cache: "no-store"
      });
      if (!response.ok) throw Error();
      const receipt = await response.json();
      if (receipt.day !== item.day || receipt.verifiedSlots !== 28 ||
          !Number.isSafeInteger(receipt.publishedAt) || receipt.publishedAt <= 0) throw Error();
      result.textContent = item.day + " confirmed / 28 slots / " + receipt.publishedAt;
      queue[index++] = null;
      render();
    } catch {
      result.textContent = "Stopped at " + item.day + ". Check the official receipt before retrying.";
    } finally {
      busy = false;
    }
  });
})();
`;

function batchForm() {
  const digest = createHash("sha256").update(batchScript).digest("base64");
  const response = respond(200, `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Daily history import</title>
<main><h1>Daily history import</h1>
<p>Choose one JSON list of daily files, newest first. Selection stays in this tab.
Verify the catalog and authorize each file separately before publishing. Check the receipt before proceeding.</p>
<label>History bundle <input id="bundle" type="file" accept=".json"></label>
<p id="progress" role="status">No bundle selected</p>
<p id="next"></p><button type="button" id="publish" disabled>Publish edition</button>
<p id="result" role="status"></p></main><script>${batchScript}</script></html>`, true);
  response.headers.set("Content-Security-Policy",
    "default-src 'none'; script-src 'sha256-" + digest + "'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'");
  return response;
}

// The private publisher registers the hash of one exact, nonce-bearing file
// in D1. Recheck the grant in the same transaction as the activation trigger.
const livePermit = `SELECT day, catalog_version FROM daily_permits
  WHERE payload_sha256=? AND revoked_at IS NULL AND used_at IS NULL
    AND unixepoch() BETWEEN issued_at AND expires_at AND day <= date('now','+8 hours')
    AND catalog_version=(SELECT version FROM daily_catalog WHERE id=1)`;

export async function dailyIngest(request: Request, db: PlayDatabase): Promise<Response> {
  if (request.method === "GET" && request.url === origin + "/ops/daily-ingest?batch") return batchForm();
  if (request.url !== origin + "/ops/daily-ingest") return respond(404);
  if (request.method === "GET") return respond(200, form, true);
  if (request.method !== "POST") return respond(405);
  if (request.headers.get("origin") !== origin) return respond(403);
  const length = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(length) || length < 1 || length > 94_000 || request.headers.has("content-encoding") ||
      !/^multipart\/form-data;/i.test(request.headers.get("content-type") ?? "")) return respond(400);

  let step = 400;
  try {
    const data = await request.formData();
    const file = data.get("edition");
    if (!file || typeof file === "string" || file.size > 90_000 || Array.from(data.keys()).length !== 1) {
      return respond(400);
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const key = createHash("sha256").update(bytes).digest("hex");
    step = 503;
    const permit = await db.prepare(livePermit).bind(key).first<{ day: string; catalog_version: number }>();
    if (!permit) return respond(403);
    step = 422;
    const { csv, review, nonce } = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (typeof csv !== "string" || typeof nonce !== "string" || !/^[0-9a-f]{64}$/.test(nonce)) return respond(422);
    const { date, rows, colorHash, catalogVersion } = validateEdition(csv, review);
    if (date > dailyDate() || date !== permit.day || catalogVersion !== permit.catalog_version) return respond(409);
    const slots = rows.map(({ id, slot, revision, contentHash }) => ({ id, slot, revision, contentHash }));
    const digest = createHash("sha256").update(JSON.stringify({ date, colorHash, slots })).digest("hex");
    const edition = [date, digest, colorHash, catalogVersion, JSON.stringify(rows), JSON.stringify(review)];
    const guard = [key, date, catalogVersion];
    const permitted = `EXISTS (${livePermit} AND day=? AND catalog_version=?)`;
    step = 503;
    const [, , used, receipt] = await db.batch<Record<string, unknown>>([
      db.prepare(`INSERT INTO daily_editions(day,digest,color_hash,catalog_version,items,review)
        SELECT ?,?,?,?,?,? WHERE ${permitted}`).bind(...edition, ...guard),
      db.prepare(`UPDATE daily_editions SET published_at=unixepoch()*1000
        WHERE day=? AND digest=? AND color_hash=? AND catalog_version=? AND items=? AND review=?
          AND published_at IS NULL AND revoked_at IS NULL AND ${permitted}`).bind(...edition, ...guard),
      // A missing receipt violates used_at's CHECK and rolls back the whole batch.
      db.prepare(`UPDATE daily_permits SET used_at=CASE WHEN EXISTS (
        SELECT 1 FROM active_editions e WHERE e.day=? AND e.digest=? AND e.color_hash=?
          AND 28=(SELECT count(*) FROM daily_slots s JOIN json_each(?) item
            ON s.slot=(item.value ->> 'slot') AND s.item_id=(item.value ->> 'id')
            AND s.revision=(item.value ->> 'revision') AND s.content_hash=(item.value ->> 'contentHash')
            WHERE s.day=e.day)
        ) THEN unixepoch() ELSE -1 END WHERE payload_sha256=? AND used_at IS NULL AND revoked_at IS NULL
        RETURNING day`).bind(date, digest, colorHash, JSON.stringify(slots), key),
      db.prepare(`SELECT s.slot,s.item_id,s.revision,s.content_hash,e.published_at
        FROM active_editions e JOIN daily_slots s ON s.day=e.day
        WHERE e.day=? AND e.digest=? AND e.color_hash=?`).bind(date, digest, colorHash),
    ]);
    if (used.results.length !== 1 || receipt.results.length !== 28 ||
        !slots.every(slot => receipt.results.some(row => row.slot === slot.slot && row.item_id === slot.id &&
          row.revision === slot.revision && row.content_hash === slot.contentHash))) return respond(409);
    return respond(200, JSON.stringify({ day: date, verifiedSlots: 28, publishedAt: receipt.results[0].published_at }));
  } catch {
    // Do not echo or log private content, validation details or database errors.
    return respond(step);
  }
}
