import { useState } from "react";
import { lang, t, type Key } from "../i18n";
import { isTauri } from "../lib/native";
import { ErrorBox, errMsg } from "./ui";

/** Video del canale YouTube wolmuti. Nessun video è dentro il programma: si apre nel browser, solo con un clic. */
const PRESENTAZIONE = { it: "https://youtu.be/z6w1X27iUWw", altre: "https://youtu.be/HLsbcnPoquo" };

export interface VideoInfo {
  titolo: Key;
  /** Indirizzo del video; vuoto = non ancora pubblicato. */
  url: string;
}

export const VIDEO: VideoInfo[] = [
  { titolo: "come_iniziare", url: "" },
  { titolo: "presentazione", url: lang() === "it" ? PRESENTAZIONE.it : PRESENTAZIONE.altre },
];

export async function openExternal(url: string) {
  if (isTauri()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    await openUrl(url);
  } else window.open(url, "_blank", "noreferrer");
}

/** Riquadro 16:9 del video. */
export function VideoBox({ video }: { video: VideoInfo }) {
  const [error, setError] = useState("");
  return (
    <>
      <ErrorBox error={error} />
      <button className="video" disabled={!video.url} onClick={() => openExternal(video.url).catch((e) => setError(errMsg(e)))}>
        {video.url && <span className="play" aria-hidden="true" />}
        <span>{t(video.titolo)}</span>
        <small>{video.url ? t("si_apre_da_youtube") : t("video_in_arrivo")}</small>
      </button>
    </>
  );
}
