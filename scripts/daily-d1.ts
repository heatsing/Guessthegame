import { fileURLToPath } from "node:url";
import { unstable_readConfig } from "wrangler";
import { z } from "zod";

export type Query = (sql: string, params?: (string | number)[]) => Promise<Record<string, unknown>[]>;

const worker = "guessthegame";
const domain = "guessthegame.net";
const database = "guessthegame-questions";
const binding = "PLAY_DB";
const success = z.object({
  success: z.literal(true),
  errors: z.array(z.unknown()).max(0).optional(),
});
const statement = success.extend({ results: z.array(z.record(z.unknown())) });

function productionDatabase(account: string) {
  try {
    const config = z.object({
      name: z.literal(worker),
      account_id: z.literal(account).optional(),
      routes: z.array(z.union([z.string(), z.object({
        pattern: z.string(), custom_domain: z.boolean().optional(),
      })])),
      d1_databases: z.array(z.object({
        binding: z.string(), database_name: z.string().optional(), database_id: z.string().optional(),
      })),
    }).parse(unstable_readConfig(
      { config: fileURLToPath(new URL("../wrangler.jsonc", import.meta.url)) },
      { hideWarnings: true },
    ));
    const matches = config.d1_databases.filter((db) => db.binding === binding);
    const customDomain = config.routes.some((route) =>
      typeof route !== "string" && route.pattern === domain && route.custom_domain === true);
    if (!customDomain || matches.length !== 1 || matches[0].database_name !== database) throw new Error();
    return z.string().uuid().parse(matches[0].database_id);
  } catch {
    throw new Error("Production Wrangler configuration mismatch");
  }
}

export async function verifiedProduction(): Promise<Query> {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!account || !/^[a-f0-9]{32}$/i.test(account) || !token?.trim()) {
    throw new Error("Missing or invalid production credentials");
  }
  const readToken = process.env.CLOUDFLARE_WORKERS_READ_TOKEN || token;
  const uuid = productionDatabase(account);
  const base = `https://api.cloudflare.com/client/v4/accounts/${account}`;
  const dbPath = `/d1/database/${uuid}`;

  // Do not propagate fetch errors, response bodies, SQL or parameters to the caller's logs.
  async function request(path: string, credential: string, operation: string, body?: object) {
    try {
      const response = await fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: { Authorization: `Bearer ${credential}`, "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) throw new Error();
      return success.extend({ result: z.unknown() }).parse(await response.json()).result;
    } catch {
      throw new Error(operation + " failed");
    }
  }

  const settings = await request(`/workers/scripts/${worker}/settings`, readToken, "Worker settings");
  const live = z.object({
    bindings: z.array(z.object({ name: z.string(), type: z.string(), id: z.unknown() })),
  }).safeParse(settings);
  const matches = live.success && live.data.bindings.filter((entry) => entry.name === binding);
  if (!matches || matches.length !== 1 || matches[0].type !== "d1" || matches[0].id !== uuid) {
    throw new Error("Production Worker binding mismatch");
  }
  const domains = await request(`/workers/domains?hostname=${domain}`, readToken, "Worker domain");
  if (!z.array(z.object({
    hostname: z.literal(domain), service: z.literal(worker), environment: z.literal("production"),
  })).length(1).safeParse(domains).success) {
    throw new Error("Production Worker domain mismatch");
  }
  const databaseInfo = await request(dbPath, token, "D1 metadata");
  if (!z.object({ uuid: z.literal(uuid), name: z.literal(database) }).safeParse(databaseInfo).success) {
    throw new Error("Production D1 database mismatch");
  }

  // One atomic statement per call. A failed or ambiguous result must be reconciled, never retried here.
  return async (sql, params = []) => {
    const result = await request(dbPath + "/query", token, "D1 query", { sql, params });
    const parsed = z.array(statement).length(1).safeParse(result);
    if (!parsed.success) throw new Error("Inconclusive D1 statement result");
    return parsed.data[0].results;
  };
}
