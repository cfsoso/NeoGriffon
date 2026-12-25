# NeoGriffon 依赖安装脚本（可重复执行）
# 作用：npm install + 把 Electron 运行时下载解压到 node_modules/electron/dist
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

# 所有缓存都放工程内，避免写系统目录
$env:npm_config_cache = Join-Path $root '.npm-cache'
$env:ELECTRON_CACHE = Join-Path $root '.electron-cache'
$env:ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/'

Write-Host '==> npm install'
& npm install --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'npm install 失败' }

$dist = Join-Path $root 'node_modules\electron\dist'
$exe = Join-Path $dist 'electron.exe'
if (-not (Test-Path $exe)) {
  Write-Host '==> 下载 Electron 运行时'
  & node tools\fetch-electron.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Electron 运行时下载失败' }
  $zip = Get-ChildItem $root -Filter 'electron-v*-win32-x64.zip' | Select-Object -First 1
  if (-not $zip) { throw '找不到 electron zip' }
  New-Item -ItemType Directory -Force -Path $dist | Out-Null
  Write-Host '==> 解压 Electron 运行时'
  & tar.exe -xf $zip.FullName -C $dist
  if ($LASTEXITCODE -ne 0) { throw '解压失败' }
  Set-Content -Path (Join-Path $root 'node_modules\electron\path.txt') -Value 'electron.exe' -Encoding ASCII -NoNewline
}

Write-Host '==> 静态检查'
& node tools\static-check.mjs
if ($LASTEXITCODE -ne 0) { Write-Host '静态检查未全部通过，请检查上面的输出' ; exit 1 }
Write-Host '==> 完成，双击 启动.bat 即可运行'
