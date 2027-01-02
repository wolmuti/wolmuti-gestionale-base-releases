// Prepara la voce "gestionale-base" di Software wolmuti dai file della cartella v<versione>.
// Uso: node voce.mjs <cartella con installer, .sig e manuali> <data> [senza-firma] > voce.json
// Con "senza-firma" il sito pubblica i file ma non propone l'aggiornamento automatico.
import { readdirSync, readFileSync } from "node:fs";
const V = "0.5.0-beta.3", P = `WolmutiGestionaleBase_${V}_`, dir = process.argv[2];
const presenti = new Set(readdirSync(dir));
const f = (os, nome, it, en, extra = {}) => {
  if (!presenti.has(nome)) throw new Error("manca " + nome);
  return { os, ...extra, nome, it, en };
};
const m = (lingua, nome, testo) => f("manuale", nome, testo, testo, { lingua });
const M = `Wolmuti-Gestionale-Base-${V}-`;
const agg = (nome) => process.argv[4] === "senza-firma" ? null : ({ file: nome, sig: readFileSync(`${dir}/${nome}.sig`, "utf8").trim() });
const corpo = {
  it: "Gestionale gratuito per micro e piccole imprese: clienti e fornitori, magazzino, importazione degli articoli dalle fatture dei fornitori, preventivi, DDT, fatture e fattura elettronica XML (FatturaPA), anche per forfettari con IVA, scadenzario, backup automatico, uso su un PC o in rete (anche misto: server Windows con postazioni Mac o Linux, e viceversa). In italiano, inglese, francese, portoghese e spagnolo.",
  en: "Free management software for micro and small businesses: customers and suppliers, warehouse, item import from suppliers' invoices, quotes, delivery notes, invoices and Italian e-invoice XML (FatturaPA), also for flat-rate businesses charging VAT, due dates, automatic backup, single PC or network use (also mixed: a Windows server with Mac or Linux workstations, and vice versa). In Italian, English, French, Portuguese and Spanish.",
};
const voce = {
  nome: "Wolmuti Gestionale Base",
  nome_en: "Wolmuti Gestionale Base",
  versione: V,
  data: process.argv[3],
  repo: "wolmuti/wolmuti-gestionale-base-releases",
  tag: "v" + V,
  pagina: "https://wolmuti.com/it/gestionale-base/",
  youtube_it: "https://youtu.be/z6w1X27iUWw",
  youtube_en: "https://youtu.be/HLsbcnPoquo",
  note: "Importa articoli, costi e quantità dalle fatture elettroniche dei fornitori; nuova scelta «Forfettario con IVA in fattura» per il 2027. In rete aggiorna insieme server e postazioni.",
  descrizione_it: corpo.it,
  descrizione_en: corpo.en,
  file: [
    f("windows", P + "windows_x64-setup.exe", "Windows 10/11 (64 bit) - installer .exe", "Windows 10/11 (64-bit) - .exe installer"),
    f("windows", P + "windows_x64.zip", "Windows - installer compresso .zip con istruzioni", "Windows - compressed .zip installer with instructions"),
    f("windows", P + "windows_arm64-setup.exe", "Windows con processore ARM – installer .exe", "Windows with ARM processor – .exe installer"),
    f("windows", P + "windows_arm64.zip", "Windows con processore ARM – installer .zip con istruzioni", "Windows with ARM processor – .zip installer with instructions"),
    f("macos", P + "macos_universal.dmg", "macOS (Apple Silicon e Intel) - .dmg", "macOS (Apple Silicon and Intel) - .dmg"),
    f("macos", P + "macos_universal.zip", "macOS - compresso .zip con istruzioni", "macOS - compressed .zip with instructions"),
    f("linux", P + "linux_x64.deb", "Linux - .deb (Ubuntu, Debian, Mint)", "Linux - .deb (Ubuntu, Debian, Mint)"),
    f("linux", P + "linux_x64.rpm", "Linux - .rpm (Fedora, openSUSE)", "Linux - .rpm (Fedora, openSUSE)"),
    f("linux", P + "linux_x64.AppImage", "Linux - AppImage (tutte le distribuzioni)", "Linux - AppImage (any distribution)"),
    f("linux", P + "linux_x64.zip", "Linux - compresso .zip con istruzioni", "Linux - compressed .zip with instructions"),
    f("linux", P + "linux_arm64.deb", "Linux ARM 64 bit – .deb", "Linux ARM 64-bit – .deb"),
    f("linux", P + "linux_arm64.rpm", "Linux ARM 64 bit – .rpm", "Linux ARM 64-bit – .rpm"),
    f("linux", P + "linux_arm64.AppImage", "Linux ARM 64 bit – AppImage", "Linux ARM 64-bit – AppImage"),
    f("linux", P + "linux_arm64.zip", "Linux ARM 64 bit – .zip con istruzioni", "Linux ARM 64-bit – .zip with instructions"),
    m("it", `Manuale-${M}IT.pdf`, "Manuale in italiano (PDF)"),
    m("en", `User-Guide-${M}EN.pdf`, "Manual in English (PDF)"),
    m("fr", `Manuel-${M}FR.pdf`, "Manuel en français (PDF)"),
    m("pt", `Manual-${M}PT.pdf`, "Manual em português (PDF)"),
    m("es", `Manual-${M}ES.pdf`, "Manual en español (PDF)"),
    f("updater", P + "macos_universal.app.tar.gz", "Pacchetto per l'aggiornamento automatico su macOS", "Automatic update package for macOS"),
  ],
  aggiornamento: {
    "windows-x86_64": agg(P + "windows_x64-setup.exe"),
    "linux-x86_64": agg(P + "linux_x64.AppImage"),
    "windows-aarch64": agg(P + "windows_arm64-setup.exe"),
    "linux-aarch64": agg(P + "linux_arm64.AppImage"),
    "darwin-aarch64": agg(P + "macos_universal.app.tar.gz"),
    "darwin-x86_64": agg(P + "macos_universal.app.tar.gz"),
  },
};
if (process.argv[4] === "senza-firma") voce.aggiornamento = [];
console.log(JSON.stringify(voce, null, 1));
