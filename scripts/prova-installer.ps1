# Prova reale dell'installer Windows: versione precedente, aggiornamento con dati conservati, avvio, disinstallazione.
$ErrorActionPreference = "Stop"
$setup = (Get-ChildItem out/*-setup.exe | Select-Object -First 1).FullName
$dir = "$env:ProgramFiles\Gestionale Base"
$dati = "$env:ProgramData\Gestionale Base"
$menu = "$env:ProgramData\Microsoft\Windows\Start Menu\Programs"
$chiave = "HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Gestionale Base"
function Installa($f) { $p = Start-Process $f "/S" -Wait -PassThru; if ($p.ExitCode -ne 0) { throw "Installer: codice $($p.ExitCode)" } }
function Verifica($ok, $cosa) { if (-not $ok) { throw "NON RIUSCITO: $cosa" }; Write-Host "ok: $cosa" }

if ($env:SISTEMA -eq "windows_x64") {
  $v = "0.4.0-beta.4"
  Invoke-WebRequest "https://raw.githubusercontent.com/wolmuti/wolmuti-gestionale-base-releases/main/v$v/GestionaleBase_${v}_x64-setup.exe" -OutFile vecchio.exe
  Installa (Resolve-Path vecchio.exe).Path
  Verifica (Test-Path "$menu\Gestionale Base.lnk") "versione precedente installata"
}
New-Item -ItemType Directory -Force $dati | Out-Null
Set-Content "$dati\prova.txt" "dati"
Installa $setup
Verifica ((Get-ItemProperty $chiave).DisplayName -eq "Wolmuti Gestionale Base") "nome nell'elenco dei programmi"
Verifica (Test-Path "$menu\Wolmuti Gestionale Base.lnk") "collegamento con il nuovo nome"
Verifica (-not (Test-Path "$menu\Gestionale Base.lnk")) "nessun collegamento con il vecchio nome"
Verifica (Test-Path "$dati\prova.txt") "dati conservati dopo l'aggiornamento"

$env:HTTPS_PROXY = "http://127.0.0.1:9"
$app = Start-Process "$dir\gestionale-base.exe" -PassThru
Start-Sleep 12
Verifica (-not $app.HasExited) "il programma si avvia"
Stop-Process -Id $app.Id
Start-Sleep 2

Start-Process "$dir\uninstall.exe" "/S" -Wait
for ($i = 0; $i -lt 20 -and (Test-Path "$dir\gestionale-base.exe"); $i++) { Start-Sleep 1 }
Verifica (-not (Test-Path "$dir\gestionale-base.exe")) "programma disinstallato"
Verifica (-not (Test-Path "$menu\Wolmuti Gestionale Base.lnk")) "collegamento tolto"
Verifica (Test-Path "$dati\prova.txt") "dati conservati dopo la disinstallazione"
