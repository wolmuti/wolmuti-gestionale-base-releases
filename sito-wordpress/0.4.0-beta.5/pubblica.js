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
  const N = "Wolmuti Gestionale Base", V = "Gestionale Base", E = "Basic Business Manager";
  const nome = (s) => s.split(E).join(N).replace(/(?<!Wolmuti )Gestionale Base/g, N);
  const giro = {
    6: nome,
    13: (c) => uno(c, `'name' => '${V}', 'name_en' => '${E}'`, `'name' => '${N}', 'name_en' => '${N}'`),
    16: (c) => {
      const i = c.indexOf('"Free management software for micro and small businesses:'), f = c.indexOf('"],', i) + 3;
      if (i < 0) throw new Error("voce del dizionario non trovata");
      let v = c.slice(i, f);
      v = uno(v, "In Italian and English.", "In Italian, English, French, Portuguese and Spanish.");
      v = uno(v, "En italien et en anglais.", "En italien, anglais, français, portugais et espagnol.");
      v = uno(v, "Em italiano e inglês.", "Em italiano, inglês, francês, português e espanhol.");
      v = uno(v, "En italiano e inglés.", "En italiano, inglés, francés, portugués y español.");
      return c.slice(0, i) + v + c.slice(f);
    },
    30: (c) => {
      const i = c.indexOf('"gb":[{"k"'), f = c.indexOf(',"uns":[{"k"', i);
      if (i < 0 || f < 0) throw new Error("dati della demo non trovati");
      c = c.slice(0, i) + '"gb":' + JSON.stringify(demo) + c.slice(f);
      c = uno(c, `'gb' => 'it' === $l ? '${V}' : '${E}'`, `'gb' => '${N}'`);
      c = uno(c, `if ( 'ping' === $app || 'uns' === $app ) {`, `if ( 'ping' === $app || 'uns' === $app || 'gb' === $app ) {`);
      c = uno(c, `( 'uns' === $app ? 'wns' : 'wolmuti-ping' )`, `( 'uns' === $app ? 'wns' : ( 'gb' === $app ? 'gb-0.4.5' : 'wolmuti-ping' ) )`);
      return uno(c, "/* Wolmuti Ping e Wolmuti Network Scan sono", "/* Wolmuti Ping, Wolmuti Network Scan e Wolmuti Gestionale Base sono");
    },
  };
  const esito = [];
  const copia = (name, code) => api("code-snippets/v1/snippets", { method: "POST", body: JSON.stringify({ name, code, active: false, scope: "global" }) });
  for (const id of Object.keys(giro).map(Number).filter((x) => !solo || solo.includes(x))) {
    const s = await api("code-snippets/v1/snippets/" + id);
    const nuovo = giro[id](s.code);
    if (!prova) {
      await copia("COPIA 30-12-2026 prima di Wolmuti Gestionale Base – " + s.name, s.code);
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
      await copia("COPIA 30-12-2026 prima di Wolmuti Gestionale Base – configurazione di Software wolmuti (solo testo)", "$copia = <<<'DATI'\n" + testo + "\nDATI;\n");
      const b = new URLSearchParams({ wolmuti_config: JSON.stringify(cfg), _wpnonce: doc.querySelector("#_wpnonce").value });
      const dopo = new DOMParser().parseFromString(await fetch(url, { method: "POST", body: b }).then((r) => r.text()), "text/html");
      const letto = JSON.parse(dopo.querySelector("textarea[name=wolmuti_config]").value);
      if (JSON.stringify(letto["gestionale-base"]) !== JSON.stringify(voce) || JSON.stringify({ ...letto, "gestionale-base": 0 }) !== altri) throw new Error("configurazione salvata diversa da quella prevista");
    }
    esito.push(["config", voce.versione, voce.file.length + " file"]);
  }
  if (!solo || solo.includes("pagine")) {
    for (const id of [92, 93, 214, 215, 216]) {
      const p = await api(`wp/v2/pages/${id}?context=edit&_fields=title`);
      if (![V + " BETA", E + " BETA", N + " BETA"].includes(p.title.raw)) throw new Error("titolo inatteso " + p.title.raw);
      if (!prova) await api("wp/v2/pages/" + id, { method: "POST", body: JSON.stringify({ title: N + " BETA" }) });
      esito.push(["titolo", id, p.title.raw]);
    }
    for (const id of [153, 284, 286, 288, 290]) {
      const p = await api(`wp/v2/pages/${id}?context=edit&_fields=content`);
      const nuovo = nome(p.content.raw);
      if (!prova && nuovo !== p.content.raw) await api("wp/v2/pages/" + id, { method: "POST", body: JSON.stringify({ content: nuovo }) });
      esito.push(["pagina", id, p.content.raw.length, nuovo.length]);
    }
  }
  return esito;
}
