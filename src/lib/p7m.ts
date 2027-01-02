// Estrae il contenuto di un file firmato .p7m (CAdES/CMS "signedData"), in binario (DER o BER) oppure in Base64.
// La firma NON viene verificata: qui serve solo leggere la fattura. I file arrivano da altri, quindi ogni lunghezza è controllata.

interface Nodo {
  tag: number;
  da: number;
  a: number;
  dopo: number;
}

const MAX_LIVELLI = 24;
const errore = () => new Error("p7m");

function nodo(b: Uint8Array, p: number, fine: number, livello = 0): Nodo {
  if (livello > MAX_LIVELLI || p + 2 > fine) throw errore();
  const tag = b[p];
  if ((tag & 0x1f) === 0x1f) throw errore(); // etichette lunghe: non usate in queste strutture
  const l = b[p + 1];
  let da = p + 2;
  if (l === 0x80) {
    // Lunghezza indefinita (BER): si leggono gli elementi fino ai due zeri finali.
    if (!(tag & 0x20)) throw errore();
    let q = da;
    for (;;) {
      if (q + 2 > fine) throw errore();
      if (b[q] === 0 && b[q + 1] === 0) return { tag, da, a: q, dopo: q + 2 };
      q = nodo(b, q, fine, livello + 1).dopo;
    }
  }
  let len = l;
  if (l > 0x80) {
    const n = l & 0x7f;
    if (n > 4 || da + n > fine) throw errore();
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + b[da++];
  }
  if (da + len > fine) throw errore();
  return { tag, da, a: da + len, dopo: da + len };
}

function figli(b: Uint8Array, n: Nodo, max = Infinity): Nodo[] {
  const out: Nodo[] = [];
  for (let p = n.da; p < n.a && out.length < max; ) {
    const f = nodo(b, p, n.a);
    out.push(f);
    p = f.dopo;
  }
  return out;
}

/** Contenuto di una OCTET STRING, anche divisa in pezzi. */
function pezzi(b: Uint8Array, n: Nodo, out: Uint8Array[], livello = 0) {
  if (livello > MAX_LIVELLI) throw errore();
  if (n.tag === 0x04) out.push(b.subarray(n.da, n.a));
  else if (n.tag === 0x24) for (const f of figli(b, n)) pezzi(b, f, out, livello + 1);
  else throw errore();
}

const SIGNED_DATA = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x07, 0x02];

function contenutoFirmato(b: Uint8Array): Uint8Array {
  const radice = nodo(b, 0, b.length);
  if (radice.tag !== 0x30) throw errore();
  const [oid, involucro] = figli(b, radice, 2);
  if (oid?.tag !== 0x06 || oid.a - oid.da !== SIGNED_DATA.length || SIGNED_DATA.some((x, i) => b[oid.da + i] !== x)) throw errore();
  if (involucro?.tag !== 0xa0) throw errore();
  const signedData = figli(b, involucro, 1)[0];
  if (signedData?.tag !== 0x30) throw errore();
  const incapsulato = figli(b, signedData, 3)[2]; // versione, algoritmi, contenuto
  if (incapsulato?.tag !== 0x30) throw errore();
  const esterno = figli(b, incapsulato, 2)[1]; // assente se la firma è separata dal file
  if (esterno?.tag !== 0xa0) throw errore();
  const parti: Uint8Array[] = [];
  for (const f of figli(b, esterno)) pezzi(b, f, parti);
  const out = new Uint8Array(parti.reduce((s, p) => s + p.length, 0));
  let pos = 0;
  for (const p of parti) {
    out.set(p, pos);
    pos += p.length;
  }
  return out;
}

function daBase64(b: Uint8Array): Uint8Array {
  const s = new TextDecoder("windows-1252").decode(b).replace(/-----(BEGIN|END)[^-\r\n]*-----/g, "").replace(/\s+/g, "");
  if (!s || !/^[A-Za-z0-9+/]+={0,2}$/.test(s)) throw errore();
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

/** True se il file comincia come un testo XML (anche con BOM, spazi iniziali o UTF-16). */
export function sembraXml(b: Uint8Array): boolean {
  let i = 0;
  while (i < b.length && i < 64 && [0xef, 0xbb, 0xbf, 0xff, 0xfe, 0x00, 0x09, 0x0a, 0x0d, 0x20].includes(b[i])) i++;
  return b[i] === 0x3c;
}

/** Toglie la firma (o le firme: un file può essere firmato più volte) e restituisce l'XML. */
export function togliFirma(b: Uint8Array): Uint8Array {
  for (let giro = 0; giro < 6; giro++) {
    if (sembraXml(b)) return b;
    b = b[0] === 0x30 && (b[1] & 0x80) ? contenutoFirmato(b) : daBase64(b);
  }
  throw errore();
}
