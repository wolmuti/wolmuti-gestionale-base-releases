import { useState } from "react";
import { VIDEO, VideoBox, openExternal } from "../components/Video";
import { ErrorBox, errMsg } from "../components/ui";
import { paginaProgramma, t, type Key } from "../i18n";

/** Guida rapida, sempre disponibile anche senza Internet. */
const PASSI: [Key, Key][] = [
  ["guida_azienda", "guida_azienda_testo"],
  ["guida_anagrafiche", "guida_anagrafiche_testo"],
  ["guida_importa", "guida_importa_testo"],
  ["guida_documenti", "guida_documenti_testo"],
  ["guida_xml", "guida_xml_testo"],
  ["guida_scadenze", "guida_scadenze_testo"],
  ["guida_backup", "guida_backup_testo"],
  ["guida_rete", "guida_rete_testo"],
];

export default function Guide() {
  const [error, setError] = useState("");
  const principale = VIDEO.find((v) => v.url) ?? VIDEO[0];
  return (
    <>
      <h1>{t("guida_e_video")}</h1>
      <ErrorBox error={error} />
      <div className="two">
        <div>
          <VideoBox video={principale} />
          <div className="toolbar" style={{ marginTop: 12 }}>
            <button className="primary" onClick={() => openExternal(paginaProgramma()).catch((e) => setError(errMsg(e)))}>{t("manuale_sul_sito")}</button>
          </div>
        </div>
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>{t("altri_video")}</h2>
          {VIDEO.filter((v) => v !== principale).map((v) => (
            <p key={v.titolo}>
              {v.url ? <button className="link" onClick={() => openExternal(v.url).catch((e) => setError(errMsg(e)))}>{t(v.titolo)}</button> : <>{t(v.titolo)}: {t("video_in_arrivo")}</>}
            </p>
          ))}
        </div>
      </div>
      <div className="panel">
        <h2 style={{ marginTop: 0 }}>{t("guida_rapida")}</h2>
        <p className="muted">{t("guida_rapida_offline")}</p>
        <ol>
          {PASSI.map(([titolo, testo]) => (
            <li key={titolo} style={{ marginBottom: 10 }}><strong>{t(titolo)}</strong><br />{t(testo)}</li>
          ))}
        </ol>
      </div>
    </>
  );
}
