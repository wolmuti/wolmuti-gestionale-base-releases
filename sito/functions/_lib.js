export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

export const today = () => new Date().toISOString().slice(0, 10);

export const country = (request) => {
  const c = request.cf && request.cf.country;
  return typeof c === "string" && /^[A-Z]{2}$/.test(c) && c !== "XX" && c !== "T1" ? c : null;
};

/** Sistema operativo del visitatore ricavato dallo user agent (solo per i download). */
export function osFromUserAgent(ua = "") {
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  if (/Windows/i.test(ua)) return "windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macos";
  if (/CrOS/i.test(ua)) return "chromeos";
  if (/Linux|X11|BSD/i.test(ua)) return "linux";
  return "altro";
}
