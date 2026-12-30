# Prova reale dell'installer Windows: beta.4 con un archivio dentro, aggiornamento con dati conservati, avvio, disinstallazione.
# Poi lo stesso passaggio con le opzioni usate dal pulsante «Aggiorna ora».
$ErrorActionPreference = "Stop"
$setup = (Get-ChildItem out/*-setup.exe | Select-Object -First 1).FullName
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
function Regola { (Get-NetFirewallRule -DisplayName "Prova gestionale" | Get-NetFirewallApplicationFilter).Program }
function Controlla {
  Verifica ((Get-ItemProperty $chiave).DisplayName -eq "Wolmuti Gestionale Base") "nome nell'elenco dei programmi"
  Verifica ((Get-ItemProperty $chiave).DisplayVersion -eq "0.4.0-beta.5") "versione nell'elenco dei programmi"
  Verifica (Test-Path "$menu\Wolmuti Gestionale Base.lnk") "collegamento con il nuovo nome"
  Verifica (-not (Test-Path "$menu\Gestionale Base.lnk")) "nessun collegamento con il vecchio nome"
  $punta = (New-Object -ComObject WScript.Shell).CreateShortcut("$menu\Wolmuti Gestionale Base.lnk").TargetPath
  Verifica ($punta -eq $nuovo) "il collegamento apre il programma nuovo"
  Verifica (-not (Test-Path $vecchio)) "nessun eseguibile con il vecchio nome"
  Verifica ((Get-Item $nuovo).VersionInfo.FileDescription -eq "Wolmuti Gestionale Base") "nome nelle proprietà del file"
  Verifica ((Regola) -eq $nuovo) "regola del firewall passata al nuovo eseguibile"
}

$v = "0.4.0-beta.4"
Invoke-WebRequest "https://raw.githubusercontent.com/wolmuti/wolmuti-gestionale-base-releases/main/v$v/GestionaleBase_${v}_x64-setup.exe" -OutFile vecchio.exe
$beta4 = (Resolve-Path vecchio.exe).Path
$env:HTTPS_PROXY = "http://127.0.0.1:9"

Installa $beta4
Verifica (Test-Path "$menu\Gestionale Base.lnk") "versione precedente installata"
New-NetFirewallRule -DisplayName "Prova gestionale" -Direction Inbound -Action Allow -Program $vecchio | Out-Null
New-Item -ItemType Directory -Force $conf | Out-Null
[IO.File]::WriteAllText("$conf\config.json", '{"mode":"locale","port":8765,"telemetry":false,"eula_version":1,"last_version":"0.4.0-beta.4","install_stats":false,"lang":"en"}')
Avvia $vecchio
$db = (Get-ChildItem $dati, $conf, "$env:LOCALAPPDATA\it.gestionale.base" -Recurse -Filter gestionale.db -ErrorAction SilentlyContinue | Select-Object -First 1).FullName
Verifica ($db) "archivio creato dalla $v in $db"
Sql "INSERT INTO parties(tipo, denominazione) VALUES('cliente','Cliente di prova')" | Out-Null

Installa $setup
Controlla
Avvia $nuovo
Verifica ((Sql "SELECT count(*) FROM parties WHERE denominazione='Cliente di prova'") -eq "1") "cliente conservato dopo l'aggiornamento"
Verifica ((Sql "PRAGMA integrity_check") -eq "ok") "archivio integro"
$c = Get-Content "$conf\config.json" -Raw | ConvertFrom-Json
Verifica ($c.mode -eq "locale" -and $c.lang -eq "en") "impostazioni conservate"

Start-Process "$dir\uninstall.exe" "/S" -Wait
for ($i = 0; $i -lt 20 -and (Test-Path $nuovo); $i++) { Start-Sleep 1 }
Verifica (-not (Test-Path $nuovo)) "programma disinstallato"
Verifica (-not (Test-Path "$menu\Wolmuti Gestionale Base.lnk")) "collegamento tolto"
Verifica (Test-Path $db) "dati conservati dopo la disinstallazione"

# Come fa il pulsante «Aggiorna ora» della beta.4: finestra passiva, aggiornamento, programma ancora aperto.
Installa $beta4
Set-NetFirewallRule -DisplayName "Prova gestionale" -Program $vecchio
Start-Process $vecchio
Start-Sleep 8
Installa $setup "/P /UPDATE"
Controlla
Avvia $nuovo
Verifica ((Sql "SELECT count(*) FROM parties WHERE denominazione='Cliente di prova'") -eq "1") "cliente conservato dopo «Aggiorna ora»"
Remove-NetFirewallRule -DisplayName "Prova gestionale"
