// Si esegue nella Bacheca di wolmuti.com (amministratore). Cambia solo le parti di Gestionale Base.
// pubblica({ prova: true }) mostra che cosa cambierebbe senza salvare nulla; { voce, demo } sono i dati da pubblicare.
async function pubblica({ prova, voce, demo, solo }) {
  const nonce = await fetch("/wp-admin/admin-ajax.php?action=rest-nonce", { credentials: "same-origin" }).then((r) => r.text());
  const H = { "X-WP-Nonce": nonce, "Content-Type": "application/json" };
  const api = async (url, opt = {}) => {
    const r = await fetch("/wp-json/" + url, { ...opt, headers: H });
    const j = await r.json();
    if (!r.ok) throw new Error(url + ": " + JSON.stringify(j).slice(0, 300));
    return j;
  };
  const uno = (testo, da, a) => {
    if (testo.split(da).length !== 2) throw new Error("atteso una volta, trovato " + (testo.split(da).length - 1) + ": " + da.slice(0, 80));
    return testo.replace(da, () => a);
  };
  // Etichette dei file ARM per le pagine FR, PT, ES.
  const etichette = {
    "Windows with ARM processor – .zip installer with instructions": ["Windows avec processeur ARM – installateur .zip avec instructions", "Windows com processador ARM – instalador .zip com instruções", "Windows con procesador ARM – instalador .zip con instrucciones"],
    "Linux ARM 64-bit – AppImage": ["Linux ARM 64 bits – AppImage", "Linux ARM 64 bits – AppImage", "Linux ARM 64 bits – AppImage"],
    "Linux ARM 64-bit – .zip with instructions": ["Linux ARM 64 bits – .zip avec instructions", "Linux ARM 64 bits – .zip com instruções", "Linux ARM 64 bits – .zip con instrucciones"],
  };
  const giro = {
    16: (c) => {
      const i = c.indexOf('"Free management software for micro and small businesses:'), f = c.indexOf('"],', i) + 3;
      if (i < 0 || f < 3) throw new Error("voce del dizionario non trovata");
      const nuove = Object.entries(etichette).filter(([k]) => !c.includes(`"${k}":`)).map(([k, v]) => `\n"${k}": ${JSON.stringify(v)},`).join("");
      return c.slice(0, f) + nuove + c.slice(f);
    },
    30: (c) => {
      const i = c.indexOf('"gb":[{"k"'), f = c.indexOf(',"uns":[{"k"', i);
      if (i < 0 || f < 0) throw new Error("dati della demo non trovati");
      c = c.slice(0, i) + '"gb":' + JSON.stringify(demo) + c.slice(f);
      return uno(c, "'gb-0.4.5'", "'gb-0.5'");
    },
  };
  const esito = [];
  const copia = (name, code) => api("code-snippets/v1/snippets", { method: "POST", body: JSON.stringify({ name, code, active: false, scope: "global" }) });
  for (const id of Object.keys(giro).map(Number).filter((x) => !solo || solo.includes(x))) {
    const s = await api("code-snippets/v1/snippets/" + id);
    const nuovo = giro[id](s.code);
    if (!prova) {
      await copia("COPIA 31-12-2026 prima di Wolmuti Gestionale Base 0.5 – " + s.name, s.code);
      const r = await api("code-snippets/v1/snippets/" + id, { method: "PUT", body: JSON.stringify({ code: nuovo }) });
      if (r.code !== nuovo || !r.active) throw new Error("snippet " + id + " non salvato come previsto (attivo: " + r.active + ")");
    }
    esito.push(["snippet", id, s.name, s.code.length, nuovo.length]);
  }
  if (!solo || solo.includes("config")) {
    const url = "/wp-admin/admin.php?page=wolmuti-software&tab=impostazioni";
    const doc = new DOMParser().parseFromString(await fetch(url).then((r) => r.text()), "text/html");
    const testo = doc.querySelector("textarea[name=wolmuti_config]").value;
    const cfg = JSON.parse(testo);
    if (!cfg["gestionale-base"] || !voce.file.length) throw new Error("configurazione inattesa");
    const altri = JSON.stringify({ ...cfg, "gestionale-base": 0 });
    cfg["gestionale-base"] = voce;
    if (!prova) {
      await copia("COPIA 31-12-2026 prima di Wolmuti Gestionale Base 0.5 – configurazione di Software wolmuti (solo testo)", "$copia = <<<'DATI'\n" + testo + "\nDATI;\n");
      const b = new URLSearchParams({ wolmuti_config: JSON.stringify(cfg), _wpnonce: doc.querySelector("#_wpnonce").value });
      const dopo = new DOMParser().parseFromString(await fetch(url, { method: "POST", body: b }).then((r) => r.text()), "text/html");
      const letto = JSON.parse(dopo.querySelector("textarea[name=wolmuti_config]").value);
      if (JSON.stringify(letto["gestionale-base"]) !== JSON.stringify(voce) || JSON.stringify({ ...letto, "gestionale-base": 0 }) !== altri) throw new Error("configurazione salvata diversa da quella prevista");
    }
    esito.push(["config", voce.versione, voce.file.length + " file"]);
  }
  return esito;
}
