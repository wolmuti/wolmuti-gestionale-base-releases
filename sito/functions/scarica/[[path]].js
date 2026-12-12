// /scarica/<app>/<file>: conta il download e rimanda al file in /files/<app>/<file>.
import { country, osFromUserAgent, today } from "../_lib.js";

export async function onRequestGet({ request, env, params, waitUntil }) {
  const parts = (params.path || []).map(String);
  if (parts.length !== 2 || parts.some((p) => !/^[A-Za-z0-9._-]+$/.test(p))) {
    return new Response("Non trovato", { status: 404 });
  }
  const [app, file] = parts;
  const target = new URL(`/files/${app}/${file}`, request.url);
  const exists = await env.ASSETS.fetch(new Request(target, { method: "HEAD" }));
  if (!exists.ok) return new Response("File non trovato", { status: 404 });
  // I bot non vengono contati.
  const ua = request.headers.get("user-agent") || "";
  if (!/bot|crawl|spider|preview|curl|wget/i.test(ua)) {
    waitUntil(
      env.DB.prepare("INSERT INTO download (giorno, app, file, os, paese) VALUES (?1, ?2, ?3, ?4, ?5)")
        .bind(today(), app, file, osFromUserAgent(ua), country(request))
        .run()
    );
  }
  return Response.redirect(target.toString(), 302);
}
