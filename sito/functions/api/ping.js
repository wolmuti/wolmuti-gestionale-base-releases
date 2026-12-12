// Ping anonimo inviato dall'app SOLO se l'utente ha acconsentito.
// Riceve: { app, id, versione, os, arch, modalita }. Non salva l'indirizzo IP.
import { country, json, today } from "../_lib.js";

const OS = new Set(["windows", "linux", "macos"]);
const clean = (v, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "JSON non valido" }, 400);
  }
  const id = clean(body.id, 64);
  const app = clean(body.app);
  const os = clean(body.os).toLowerCase();
  if (!/^[0-9a-f-]{16,64}$/i.test(id) || !/^[a-z0-9-]{2,40}$/.test(app) || !OS.has(os)) {
    return json({ error: "Dati non validi" }, 400);
  }
  const giorno = today();
  await env.DB.prepare(
    `INSERT INTO installazioni (id, app, versione, os, arch, modalita, paese, prima_vista, ultima_vista)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?8)
     ON CONFLICT(id) DO UPDATE SET versione = ?3, os = ?4, arch = ?5, modalita = ?6,
       paese = COALESCE(?7, paese), ultima_vista = ?8`
  )
    .bind(id, app, clean(body.versione, 20) || "?", os, clean(body.arch, 20) || "?", clean(body.modalita, 10) || null, country(request), giorno)
    .run();
  // Pulizia occasionale: installazioni inattive da più di 24 mesi.
  if (Math.random() < 0.01) {
    const limite = new Date(Date.now() - 730 * 86400000).toISOString().slice(0, 10);
    await env.DB.prepare("DELETE FROM installazioni WHERE ultima_vista < ?1").bind(limite).run();
  }
  return json({ ok: true });
}

// Permette all'utente di cancellare i dati della propria installazione.
export async function onRequestDelete({ request, env }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{16,64}$/i.test(id)) return json({ error: "Dati non validi" }, 400);
  await env.DB.prepare("DELETE FROM installazioni WHERE id = ?1").bind(id).run();
  return json({ ok: true });
}
