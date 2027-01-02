# Prova reale dell'installer Windows: versioni precedenti con un archivio dentro, aggiornamento con dati conservati, avvio,
# disinstallazione. Poi lo stesso passaggio con le opzioni usate dal pulsante «Aggiorna ora».
# Solo per le macchine di prova di GitHub: usa le cartelle vere del programma.
$ErrorActionPreference = "Stop"
if (-not $env:GITHUB_ACTIONS) { throw "Da eseguire solo su GitHub Actions: qui toccherebbe i dati veri." }
$setup = (Get-ChildItem out/*-setup.exe | Select-Object -First 1).FullName
$versione = (Get-Content package.json -Raw | ConvertFrom-Json).version
$dir = "$env:ProgramFiles\Gestionale Base"
$dati = "$env:ProgramData\Gestionale Base"
$conf = "$env:APPDATA\it.gestionale.base"
$menu = "$env:ProgramData\Microsoft\Windows\Start Menu\Programs"
$chiave = "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Gestionale Base"
$vecchio = "$dir\gestionale-base.exe"
$nuovo = "$dir\Wolmuti Gestionale Base.exe"
function Installa($f, $opz = "/S") { $p = Start-Process $f $opz -Wait -PassThru; if ($p.ExitCode -ne 0) { throw "Installer: codice $($p.ExitCode)" } }
function Verifica($ok, $cosa) { if (-not $ok) { throw "NON RIUSCITO: $cosa" }; Write-Host "ok: $cosa" }
function Avvia($exe) {
  $app = Start-Process $exe -PassThru
  Start-Sleep 15
  Verifica (-not $app.HasExited) "si avvia $(Split-Path $exe -Leaf)"
  Stop-Process -Id $app.Id
  Start-Sleep 2
}
function Sql($q) {
  $r = python -c "import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); print(*[r[0] for r in c.execute(sys.argv[2])]); c.commit()" $db $q
  if ($LASTEXITCODE -ne 0) { throw "sqlite: $q" }
  return $r
}
function Controlla {
  Verifica ((Get-ItemProperty $chiave).DisplayName -eq "Wolmuti Gestionale Base") "nome nell'elenco dei programmi"
  Verifica ((Get-ItemProperty $chiave).DisplayVersion -eq $versione) "versione nell'elenco dei programmi"
  Verifica (Test-Path "$menu\Wolmuti Gestionale Base.lnk") "collegamento con il nuovo nome"
  Verifica (-not (Test-Path "$menu\Gestionale Base.lnk")) "nessun collegamento con il vecchio nome"
  $punta = (New-Object -ComObject WScript.Shell).CreateShortcut("$menu\Wolmuti Gestionale Base.lnk").TargetPath
  Verifica ($punta -eq $nuovo) "il collegamento apre il programma nuovo"
  Verifica (-not (Test-Path $vecchio)) "nessun eseguibile con il vecchio nome"
  Verifica ((Get-Item $nuovo).VersionInfo.FileDescription -eq "Wolmuti Gestionale Base") "nome nelle proprietà del file"
}
function ControllaRegola {
  $programma = (Get-NetFirewallRule -DisplayName "Prova gestionale" | Get-NetFirewallApplicationFilter).Program
  Verifica ($programma -eq $nuovo) "regola del firewall valida per il nuovo eseguibile"
}
function Disinstalla {
  Start-Process "$dir\uninstall.exe" "/S" -Wait
  for ($i = 0; $i -lt 20 -and (Test-Path $nuovo); $i++) { Start-Sleep 1 }
  Verifica (-not (Test-Path $nuovo)) "programma disinstallato"
  Verifica (-not (Test-Path "$menu\Wolmuti Gestionale Base.lnk")) "collegamento tolto"
}
function UnCliente($quando) {
  Verifica ((Sql "SELECT count(*) FROM parties WHERE denominazione='$cliente'") -eq "1") "cliente conservato dopo $quando"
  Verifica ((Sql "PRAGMA integrity_check") -eq "ok") "archivio integro"
}

if ($env:SISTEMA -ne "windows_x64") {
  # Per ARM64 non ci sono versioni precedenti: installazione, avvio, disinstallazione.
  $env:HTTPS_PROXY = "http://127.0.0.1:9"
  Installa $setup
  Controlla
  Avvia $nuovo
  Disinstalla
  exit 0
}

# Punto fisso della storia: contiene ancora la 0.4.0-beta.4, tolta da main.
$base = "https://raw.githubusercontent.com/wolmuti/wolmuti-gestionale-base-releases/31d04ccb477c6d4367c412a026d14784cc68df3d"
$precedenti = @(
  @{ v = "0.4.0-beta.4"; file = "GestionaleBase_0.4.0-beta.4_x64-setup.exe"; exe = $vecchio },
  @{ v = "0.4.0-beta.5"; file = "WolmutiGestionaleBase_0.4.0-beta.5_windows_x64-setup.exe"; exe = $nuovo },
  @{ v = "0.5.0-beta.1"; file = "WolmutiGestionaleBase_0.5.0-beta.1_windows_x64-setup.exe"; exe = $nuovo }
)
foreach ($p in $precedenti) { Invoke-WebRequest "$base/v$($p.v)/$($p.file)" -OutFile "vecchio-$($p.v).exe" }
$env:HTTPS_PROXY = "http://127.0.0.1:9"
New-Item -ItemType Directory -Force $conf | Out-Null

foreach ($p in $precedenti) {
  Write-Host "== dalla $($p.v)"
  $prima = (Resolve-Path "vecchio-$($p.v).exe").Path
  $cliente = "Cliente della $($p.v)"
  # Ogni giro parte da un archivio vuoto: quello del giro prima si mette da parte.
  if (Test-Path "$dati\gestionale.db") { Rename-Item $dati "Gestionale Base - prima della prova $($p.v)" }
  Installa $prima
  New-NetFirewallRule -DisplayName "Prova gestionale" -Direction Inbound -Action Allow -Program $p.exe | Out-Null
  [IO.File]::WriteAllText("$conf\config.json", '{"mode":"locale","port":8765,"telemetry":false,"eula_version":1,"last_version":"' + $p.v + '","install_stats":false,"lang":"en"}')
  Avvia $p.exe
  $db = "$dati\gestionale.db"
  Verifica (Test-Path $db) "archivio creato in $db"
  Sql "INSERT INTO parties(tipo, denominazione) VALUES('cliente','$cliente')" | Out-Null

  Installa $setup
  Controlla
  ControllaRegola
  Avvia $nuovo
  UnCliente "l'aggiornamento"
  $c = Get-Content "$conf\config.json" -Raw | ConvertFrom-Json
  Verifica ($c.mode -eq "locale" -and $c.lang -eq "en") "impostazioni conservate"
  Disinstalla
  Verifica (Test-Path $db) "dati conservati dopo la disinstallazione"

  # Come fa il pulsante «Aggiorna ora»: finestra passiva, aggiornamento, programma ancora aperto.
  Installa $prima
  Set-NetFirewallRule -DisplayName "Prova gestionale" -Program $p.exe
  Start-Process $p.exe
  Start-Sleep 8
  Installa $setup "/P /UPDATE"
  Controlla
  ControllaRegola
  Avvia $nuovo
  UnCliente "«Aggiorna ora»"
  Disinstalla
  Remove-NetFirewallRule -DisplayName "Prova gestionale"
}
