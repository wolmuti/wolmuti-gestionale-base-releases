// Tema chiaro o scuro: segue il computer, si può cambiare in Impostazioni › Aspetto.
export type Tema = "auto" | "chiaro" | "scuro";
const KEY = "tema";

export function savedTema(): Tema {
  try {
    const s = localStorage.getItem(KEY);
    return s === "chiaro" || s === "scuro" ? s : "auto";
  } catch {
    return "auto";
  }
}

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function apply() {
  const s = savedTema();
  document.documentElement.dataset.tema = s === "scuro" || (s === "auto" && media().matches) ? "scuro" : "chiaro";
}

export function setTema(v: Tema) {
  if (v === "auto") localStorage.removeItem(KEY);
  else localStorage.setItem(KEY, v);
  apply();
}

export function installTema() {
  apply();
  media().addEventListener("change", apply);
}
