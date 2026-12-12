// Statistiche aggregate per la pagina /statistiche.html. Protette da chiave (segreto STATS_KEY).
import { json } from "../_lib.js";

const isoDaysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);

export async function onRequestGet({ request, env }) {
  const key = request.headers.get("x-chiave") || "";
  if (!env.STATS_KEY || key !== env.STATS_KEY) return json({ error: "Chiave non valida" }, 401);
  const url = new URL(request.url);
  const app = url.searchParams.get("app") || "";
  const days = Math.min(Math.max(parseInt(url.searchParams.get("giorni") || "90", 10) || 90, 7), 730);
  const since = isoDaysAgo(days);

  // ?1 = app ('' = tutte), ?2 = data di inizio periodo
  const A = "(?1 = '' OR app = ?1)";
  const s = (sql, date = since) => env.DB.prepare(sql).bind(app, date);
  const [tot, act, insOs, insPaese, insVer, insGiorno, dl, dlOs, dlPaese, dlGiorno, dlFile, apps] = await env.DB.batch([
    s(`SELECT COUNT(*) n FROM installazioni WHERE ${A} AND ?2 IS NOT NULL`),
    s(`SELECT COUNT(*) n FROM installazioni WHERE ${A} AND ultima_vista >= ?2`, isoDaysAgo(30)),
    s(`SELECT os k, COUNT(*) n FROM installazioni WHERE ${A} AND ?2 IS NOT NULL GROUP BY os ORDER BY n DESC`),
    s(`SELECT COALESCE(paese,'??') k, COUNT(*) n FROM installazioni WHERE ${A} AND ?2 IS NOT NULL GROUP BY k ORDER BY n DESC LIMIT 30`),
    s(`SELECT versione k, COUNT(*) n FROM installazioni WHERE ${A} AND ?2 IS NOT NULL GROUP BY versione ORDER BY n DESC LIMIT 15`),
    s(`SELECT prima_vista k, COUNT(*) n FROM installazioni WHERE ${A} AND prima_vista >= ?2 GROUP BY k ORDER BY k`),
    s(`SELECT COUNT(*) n FROM download WHERE ${A} AND giorno >= ?2`),
    s(`SELECT os k, COUNT(*) n FROM download WHERE ${A} AND giorno >= ?2 GROUP BY os ORDER BY n DESC`),
    s(`SELECT COALESCE(paese,'??') k, COUNT(*) n FROM download WHERE ${A} AND giorno >= ?2 GROUP BY k ORDER BY n DESC LIMIT 30`),
    s(`SELECT giorno k, COUNT(*) n FROM download WHERE ${A} AND giorno >= ?2 GROUP BY k ORDER BY k`),
    s(`SELECT file k, COUNT(*) n FROM download WHERE ${A} AND giorno >= ?2 GROUP BY k ORDER BY n DESC LIMIT 20`),
    env.DB.prepare(`SELECT DISTINCT app k FROM installazioni UNION SELECT DISTINCT app FROM download`),
  ]);
  const r = (x) => x.results;
  return json({
    giorni: days,
    app,
    applicazioni: r(apps).map((a) => a.k).sort(),
    installazioni: {
      totale: r(tot)[0].n,
      attive30: r(act)[0].n,
      perOs: r(insOs),
      perPaese: r(insPaese),
      perVersione: r(insVer),
      nuovePerGiorno: r(insGiorno),
    },
    download: { totale: r(dl)[0].n, perOs: r(dlOs), perPaese: r(dlPaese), perGiorno: r(dlGiorno), perFile: r(dlFile) },
  });
}
