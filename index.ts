export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  DEMO_MODE?: string;
  SET_DATA_URL?: string;
  SET_DATA_TOKEN?: string;
}

type ResultRow = {
  id: number; session_date: string; session_name: string; result: string;
  source: string; created_at: string;
};

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status, headers: { "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store", "access-control-allow-origin": "*" }
  });

function demoRows(): ResultRow[] {
  const today = new Date().toISOString().slice(0, 10);
  return [
    { id: 1, session_date: today, session_name: "Morning", result: "42", source: "DEMO", created_at: new Date().toISOString() },
    { id: 2, session_date: today, session_name: "Afternoon", result: "—", source: "Pending", created_at: new Date().toISOString() }
  ];
}

async function getResults(env: Env): Promise<ResultRow[]> {
  if (!env.DB) return demoRows();
  const { results } = await env.DB.prepare(
    "SELECT * FROM results ORDER BY session_date DESC, id DESC LIMIT 200"
  ).all<ResultRow>();
  return results ?? [];
}

async function api(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/api/health") {
    return json({ ok: true, demoMode: env.DEMO_MODE !== "false", message: "API online" });
  }
  if (url.pathname === "/api/results" && request.method === "GET") {
    const rows = await getResults(env);
    return json({ results: rows, demoMode: env.DEMO_MODE !== "false",
      sourceStatus: env.DEMO_MODE === "false" && env.SET_DATA_URL ? "configured" : "not-connected" });
  }
  if (url.pathname === "/api/statistics" && request.method === "GET") {
    const rows = (await getResults(env)).filter(r => /^\\d{2}$/.test(r.result));
    const counts = Array.from({ length: 10 }, (_, digit) => ({
      digit: String(digit), count: rows.reduce((n, r) => n + [...r.result].filter(x => x === String(digit)).length, 0)
    }));
    const pairs = Array.from({ length: 100 }, (_, n) => String(n).padStart(2, "0"))
      .map(number => ({ number, count: rows.filter(r => r.result === number).length }))
      .sort((a, b) => b.count - a.count);
    return json({ sampleSize: rows.length, digitFrequency: counts,
      mostFrequent: pairs.slice(0, 10), leastFrequent: pairs.slice(-10).reverse() });
  }
  return json({ error: "Not found" }, 404);
}

async function collect(env: Env): Promise<void> {
  // This intentionally does not scrape an unofficial website. Connect only a licensed/approved
  // source and adapt its documented response format here.
  if (env.DEMO_MODE !== "false" || !env.SET_DATA_URL) {
    await env.DB?.prepare("INSERT INTO source_runs(status, detail) VALUES('skipped', 'Demo mode or no approved source configured')").run();
    return;
  }
  try {
    const response = await fetch(env.SET_DATA_URL, {
      headers: env.SET_DATA_TOKEN ? { Authorization: `Bearer ${env.SET_DATA_TOKEN}` } : {}
    });
    if (!response.ok) throw new Error(`Source returned HTTP ${response.status}`);
    // Source-specific mapping is deliberately left disabled until its official schema is confirmed.
    await env.DB.prepare("INSERT INTO source_runs(status, detail) VALUES('connected_unmapped', 'Source reachable; response mapping still needs official schema')").run();
  } catch (error) {
    await env.DB.prepare("INSERT INTO source_runs(status, detail) VALUES('error', ?)").bind(String(error)).run();
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return api(request, env);
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(collect(env));
  }
};