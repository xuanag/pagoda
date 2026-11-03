# Cai may chu Chanh Dien Online thanh Windows Service bang NSSM (https://nssm.cc).
# Chay trong PowerShell "Run as Administrator":
#   powershell -ExecutionPolicy Bypass -File .\install-service.ps1 -AppDir C:\chanhdien -Nssm C:\tools\nssm\nssm.exe
# Bien moi truong duoc doc tu <AppDir>\server\.env (xem server\.env.example).
# Chay lai script nay moi khi sua .env: dich vu duoc tao lai voi cau hinh moi.
param(
  [string]$AppDir = "C:\chanhdien",
  [string]$Nssm = "C:\tools\nssm\nssm.exe",
  [string]$Name = "ChanhDien",
  # tai khoan it quyen de chay dich vu; truyen "LocalSystem" de giu mac dinh cua NSSM
  [string]$Account = "NT AUTHORITY\LocalService"
)
$ErrorActionPreference = "Stop"

$node = (Get-Command node -ErrorAction Stop).Source
$server = Join-Path $AppDir "server"
$envFile = Join-Path $server ".env"
$logDir = Join-Path $AppDir "logs"
if (-not (Test-Path $Nssm)) { throw "Khong thay nssm.exe tai $Nssm" }
if (-not (Test-Path (Join-Path $server "server.mjs"))) { throw "Khong thay $server\server.mjs" }
if (-not (Test-Path (Join-Path $server "node_modules"))) { throw "Chua chay 'npm ci --omit=dev' trong $server" }
if (-not (Test-Path $envFile)) { throw "Chua co $envFile (sao chep tu .env.example roi sua)" }
New-Item -ItemType Directory -Force $logDir | Out-Null

# the service account may read the app and write only the logs folder
if ($Account -ne "LocalSystem") {
  icacls $AppDir /grant "${Account}:(OI)(CI)RX" /T /Q | Out-Null
  icacls $logDir /grant "${Account}:(OI)(CI)M" /T /Q | Out-Null
}

# KEY=VALUE lines from .env, skipping comments and blanks
$vars = Get-Content $envFile -Encoding UTF8 | Where-Object { $_ -match '^\s*[A-Z_]+=.*' } | ForEach-Object { $_.Trim() }

if (Get-Service $Name -ErrorAction SilentlyContinue) {
  & $Nssm stop $Name | Out-Null
  & $Nssm remove $Name confirm | Out-Null
}
& $Nssm install $Name $node "`"$server\server.mjs`""
& $Nssm set $Name AppDirectory $server
& $Nssm set $Name AppEnvironmentExtra @vars
& $Nssm set $Name DisplayName "Chanh Dien Online"
& $Nssm set $Name Description "Chanh Dien Online: web + chat (Node.js)"
& $Nssm set $Name Start SERVICE_AUTO_START
if ($Account -ne "LocalSystem") { & $Nssm set $Name ObjectName $Account }
& $Nssm set $Name AppStdout (Join-Path $logDir "service.log")
& $Nssm set $Name AppStderr (Join-Path $logDir "service.log")
& $Nssm set $Name AppRotateFiles 1
& $Nssm set $Name AppRotateOnline 1
& $Nssm set $Name AppRotateBytes 10485760
& $Nssm set $Name AppExit Default Restart
& $Nssm set $Name AppRestartDelay 3000
& $Nssm start $Name
Get-Service $Name
Write-Host "Xong. Kiem tra: Invoke-WebRequest http://127.0.0.1:<PORT>/healthz -UseBasicParsing"
