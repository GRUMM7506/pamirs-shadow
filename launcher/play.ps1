# Запуск «Тени Памира» отдельным окном: локальный сервер + Chrome в режиме приложения.
# Сохранения живут в профиле .play-profile внутри папки игры. Закрыл окно — сервер гаснет.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$url = 'http://localhost:4173/'
$vite = Join-Path $root 'node_modules\vite\bin\vite.js'

function Test-Up {
  try { (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 1).StatusCode -eq 200 } catch { $false }
}

if (-not (Test-Path (Join-Path $root 'dist\index.html'))) {
  & node $vite build | Out-Null
}

$server = $null
if (-not (Test-Up)) {
  $server = Start-Process node -ArgumentList "`"$vite`"", 'preview', '--port', '4173', '--strictPort' -WorkingDirectory $root -WindowStyle Hidden -PassThru
  for ($i = 0; $i -lt 60 -and -not (Test-Up); $i++) { Start-Sleep -Milliseconds 250 }
}

$chrome = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($chrome) {
  $profileDir = Join-Path $root '.play-profile'
  $game = Start-Process $chrome -ArgumentList "--app=$url", "--user-data-dir=`"$profileDir`"", '--start-maximized', '--no-first-run', '--no-default-browser-check', '--autoplay-policy=no-user-gesture-required' -PassThru
  $game.WaitForExit()
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force }
} else {
  # без Chrome — обычный браузер; сервер остаётся работать, пока не перезагрузишь компьютер
  Start-Process $url
}
