import http from "node:http";

const HOST = "127.0.0.1";
const PORT = 8180;
const UPSTREAM = "https://bfuexiblfuqwykktltrp.supabase.co/functions/v1/web-catalog";
const ALLOWED_ORIGINS = new Set([
  "http://127.0.0.1:8177",
  "http://localhost:8177",
]);

const server = http.createServer(async (request, response) => {
  const origin = request.headers.origin || "";
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    response.writeHead(403, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ error: "Origin not allowed" }));
    return;
  }

  const cors = {
    "Access-Control-Allow-Origin": origin || "http://127.0.0.1:8177",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };

  if (request.method === "OPTIONS") {
    response.writeHead(204, cors);
    response.end();
    return;
  }

  if (request.url === "/health") {
    response.writeHead(200, { ...cors, "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ ok: true, service: "ithiel-latest-products-proxy" }));
    return;
  }

  if (request.method !== "GET" || request.url?.split("?")[0] !== "/api/latest-products") {
    response.writeHead(404, { ...cors, "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  try {
    const upstreamUrl = new URL(UPSTREAM);

    upstreamUrl.searchParams.set("refresh", String(Date.now()));
    const incoming = new URL(request.url, `http://${HOST}:${PORT}`);
    for (const key of ["search", "category", "subcategory", "offset", "view", "productId", "limit"]) {
      const value = incoming.searchParams.get(key);
      if (value) upstreamUrl.searchParams.set(key, value.slice(0, 100));
    }
    const upstream = await fetch(upstreamUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    const body = await upstream.text();
    response.writeHead(upstream.status, {
      ...cors,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    response.end(body);
  } catch (error) {
    response.writeHead(502, {
      ...cors,
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    response.end(JSON.stringify({ error: "No se pudo consultar el catálogo público." }));
    console.error("ITHIEL proxy error:", error?.message || error);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`ITHIEL latest-products proxy listening at http://${HOST}:${PORT}`);
});
