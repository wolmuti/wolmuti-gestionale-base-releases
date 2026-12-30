#!/usr/bin/env bash
# Prepara in out/ gli installer con i nomi pubblici e lo zip con istruzioni e licenze. Usato da release.yml.
# Variabile SISTEMA: windows_x64, windows_arm64, linux_x64, linux_arm64 oppure macos_universal.
set -euo pipefail
VERSION=$(node -p "require('./src-tauri/tauri.conf.json').version")
BASE="WolmutiGestionaleBase_${VERSION}_${SISTEMA}"
TAG="${TAG_INDICATO:-}"
if [ -z "$TAG" ]; then
  if [[ "${GITHUB_REF:-}" == refs/tags/v* ]]; then TAG="$GITHUB_REF_NAME"; else TAG="v${VERSION}"; fi
fi
[ -n "${GITHUB_ENV:-}" ] && echo "TAG=$TAG" >> "$GITHUB_ENV"

B="${BUNDLE:-src-tauri/target/release/bundle}"
[ "$SISTEMA" = macos_universal ] && B=src-tauri/target/universal-apple-darwin/release/bundle
mkdir -p out pack
case "$SISTEMA" in
  windows_*) cp "$B"/nsis/*"_${VERSION}_"*.exe "out/${BASE}-setup.exe" ;;
  linux_*)
    cp "$B"/deb/*"_${VERSION}_"*.deb "out/${BASE}.deb"
    [ -d "$B/rpm" ] && cp "$B"/rpm/*.rpm "out/${BASE}.rpm"
    [ -d "$B/appimage" ] && cp "$B"/appimage/*.AppImage "out/${BASE}.AppImage"
    ;;
  macos_universal)
    cp "$B"/dmg/*.dmg "out/${BASE}.dmg"
    # Pacchetto per l'aggiornamento automatico (l'app compressa; la firma si aggiunge dopo).
    tar -czf "out/${BASE}.app.tar.gz" -C "$B/macos" "$(ls "$B/macos" | grep '\.app$' | head -1)"
    ;;
esac
cp out/* pack/
rm -f pack/*.app.tar.gz
cp legal/LEGGIMI-README.txt legal/LICENZA-??.txt legal/THIRD-PARTY.txt pack/
if command -v zip >/dev/null; then (cd pack && zip -q -r "../out/${BASE}.zip" .); else (cd pack && 7z a -tzip "../out/${BASE}.zip" . >/dev/null); fi
# Licenza e componenti anche accanto ai file.
[ "$SISTEMA" = linux_x64 ] && cp legal/LICENZA-LICENSE.txt legal/THIRD-PARTY.txt out/
node -e '
const n = require("./novita.json")[process.argv[1]];
const nomi = { it: "Novità", en: "What is new", fr: "Nouveautés", pt: "Novidades", es: "Novedades" };
console.log(Object.entries(nomi).map(([l, t]) => `## ${t}\n${n[l].map((r) => `- ${r}`).join("\n")}`).join("\n\n"));
' "$VERSION" > out-note.md
ls -la out
