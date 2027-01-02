/** CSV con separatore ";" (compatibile con Excel in italiano) e BOM UTF-8. */
export function toCsv(rows: Record<string, unknown>[], columns: { key: string; label: string }[]): string {
  const cell = (v: unknown) => {
    let s = v === null || v === undefined ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v);
    // I testi possono arrivare da fatture di altri: un apostrofo evita che il foglio di calcolo li esegua come formule.
    if (typeof v === "string" && (/^[=@\t\r]/.test(s) || /^[+-](?![\d\s.,()/-]*$)/.test(s))) s = `'${s}`;
    if (/[";\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [columns.map((c) => cell(c.label)).join(";"), ...rows.map((r) => columns.map((c) => cell(r[c.key])).join(";"))];
  return "﻿" + lines.join("\r\n") + "\r\n";
}
