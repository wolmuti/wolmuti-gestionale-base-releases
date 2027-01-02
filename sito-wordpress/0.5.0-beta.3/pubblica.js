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
  const giro = {
    // La descrizione nuova nel dizionario, una modifica per lingua.
    16: (c) => {
      const i = c.indexOf('"Free management software for micro and small businesses:'), f = c.indexOf('"],', i) + 3;
      if (i < 0 || f < 3) throw new Error("voce del dizionario non trovata");
      let v = c.slice(i, f);
      v = uno(v, "customers and suppliers, warehouse, quotes,", "customers and suppliers, warehouse, item import from suppliers' invoices, quotes,");
      v = uno(v, "clients et fournisseurs, stock, devis,", "clients et fournisseurs, stock, importation des articles depuis les factures des fournisseurs, devis,");
      v = uno(v, "clientes e fornecedores, armazém, orçamentos,", "clientes e fornecedores, armazém, importação dos artigos das faturas dos fornecedores, orçamentos,");
      v = uno(v, "clientes y proveedores, almacén, presupuestos,", "clientes y proveedores, almacén, importación de artículos desde las facturas de los proveedores, presupuestos,");
      // Inglese (la chiave, uguale a descrizione_en di voce.mjs), francese, portoghese, spagnolo.
      const conIva = [" also for flat-rate businesses charging VAT,", " aussi pour le régime forfaitaire avec TVA,", " também para o regime forfetário com IVA,", " también para el régimen a tanto alzado con IVA,"];
      const parti = v.split("XML (FatturaPA),");
      if (parti.length !== 5) throw new Error("voce del dizionario inattesa");
      v = parti.map((x, n) => x + (n < 4 ? "XML (FatturaPA)," + conIva[n] : "")).join("");
      return c.slice(0, i) + v + c.slice(f);
    },
    30: (c) => {
      const i = c.indexOf('"gb":[{"k"'), f = c.indexOf(',"uns":[{"k"', i);
      if (i < 0 || f < 0) throw new Error("dati della demo non trovati");
      c = c.slice(0, i) + '"gb":' + JSON.stringify(demo) + c.slice(f);
      // Le immagini caricate nel 2027 stanno in un'altra cartella; quelle degli altri programmi restano dove sono.
      c = uno(c, "'/wp-content/uploads/2026/12/demo-' . ( 'uns' === $app", "'/wp-content/uploads/' . ( 'gb' === $app ? '2027/01' : '2026/12' ) . '/demo-' . ( 'uns' === $app");
      return uno(c, "'gb-0.5'", "'gb-0.5.3'");
    },
  };
  const esito = [];
  const copia = (name, code) => api("code-snippets/v1/snippets", { method: "POST", body: JSON.stringify({ name, code, active: false, scope: "global" }) });
  for (const id of Object.keys(giro).map(Number).filter((x) => !solo || solo.includes(x))) {
    const s = await api("code-snippets/v1/snippets/" + id);
    const nuovo = giro[id](s.code);
    if (!prova) {
      await copia("COPIA 02-01-2027 prima di Wolmuti Gestionale Base 0.5.0-beta.3 – " + s.name, s.code);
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
      await copia("COPIA 02-01-2027 prima di Wolmuti Gestionale Base 0.5.0-beta.3 – configurazione di Software wolmuti (solo testo)", "$copia = <<<'DATI'\n" + testo + "\nDATI;\n");
      const b = new URLSearchParams({ wolmuti_config: JSON.stringify(cfg), _wpnonce: doc.querySelector("#_wpnonce").value });
      const dopo = new DOMParser().parseFromString(await fetch(url, { method: "POST", body: b }).then((r) => r.text()), "text/html");
      const letto = JSON.parse(dopo.querySelector("textarea[name=wolmuti_config]").value);
      if (JSON.stringify(letto["gestionale-base"]) !== JSON.stringify(voce) || JSON.stringify({ ...letto, "gestionale-base": 0 }) !== altri) throw new Error("configurazione salvata diversa da quella prevista");
    }
    esito.push(["config", voce.versione, voce.file.length + " file"]);
  }
  return esito;
}
