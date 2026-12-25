# NeoGriffon 便携版构建：把 Electron 运行时 + 应用打包成可直接双击的文件夹
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$dist = Join-Path $root 'node_modules\electron\dist'
if (-not (Test-Path (Join-Path $dist 'electron.exe'))) {
  throw '缺少 Electron 运行时，请先双击 安装依赖.bat'
}

$outRoot = Join-Path $root '发布'
$out = Join-Path $outRoot 'NeoGriffon'
Write-Host "==> 输出目录: $out"
if (Test-Path $out) { Remove-Item $out -Recurse -Force }
New-Item -ItemType Directory -Force -Path $out | Out-Null

Write-Host '==> 复制 Electron 运行时'
# 先复制除 locales 外的运行时文件（locales 只拷需要的 2 个，降低磁盘峰值）
Get-ChildItem $dist | Where-Object { $_.Name -ne 'locales' } | ForEach-Object {
  Copy-Item $_.FullName $out -Recurse -Force
}
$localesSrc = Join-Path $dist 'locales'
$localesDst = Join-Path $out 'locales'
if (Test-Path $localesSrc) {
  New-Item -ItemType Directory -Force -Path $localesDst | Out-Null
  foreach ($ln in @('zh-CN.pak', 'en-US.pak', 'zh-TW.pak')) {
    $srcPak = Join-Path $localesSrc $ln
    if (Test-Path $srcPak) { Copy-Item $srcPak $localesDst -Force }
  }
}
$oldExe = Join-Path $out 'electron.exe'
$newExe = Join-Path $out 'NeoGriffon.exe'
if (Test-Path $oldExe) { Move-Item $oldExe $newExe -Force }

# 去掉 Electron 自带的默认应用，确保加载我们的 resources/app
$defaultApp = Join-Path $out 'resources\default_app.asar'
if (Test-Path $defaultApp) { Remove-Item $defaultApp -Force }

# 精简语言包：只保留中/英/繁中，其余 50+ 个 pak 占约 47MB
$keepLocales = @('zh-CN.pak', 'en-US.pak', 'zh-TW.pak')
$localesDir = Join-Path $out 'locales'
if (Test-Path $localesDir) {
  Get-ChildItem $localesDir -File | Where-Object { $keepLocales -notcontains $_.Name } | Remove-Item -Force
}

Write-Host '==> 复制应用文件'
$app = Join-Path $out 'resources\app'
New-Item -ItemType Directory -Force -Path $app | Out-Null
Copy-Item (Join-Path $root 'main.js') $app -Force
Copy-Item (Join-Path $root 'preload.js') $app -Force
Copy-Item (Join-Path $root 'package.json') $app -Force
Copy-Item (Join-Path $root 'renderer') $app -Recurse -Force
New-Item -ItemType Directory -Force -Path (Join-Path $app 'node_modules') | Out-Null
# 只复制运行时真正用到的包（codemirror + jszip 及其传递依赖），
# 不复制 electron 安装期依赖（@electron/@types/undici 等，占约 10MB 且运行时用不到）
$runtimeDeps = @(
  'codemirror', 'jszip',
  'lie', 'immediate', 'pako',
  'readable-stream', 'core-util-is', 'inherits', 'isarray',
  'process-nextick-args', 'safe-buffer', 'string_decoder', 'util-deprecate'
)
foreach ($dep in $runtimeDeps) {
  $srcDep = Join-Path $root ('node_modules\' + $dep)
  if (Test-Path $srcDep) {
    Copy-Item $srcDep (Join-Path $app 'node_modules') -Recurse -Force
  } else {
    Write-Warning ("缺少运行时依赖: " + $dep)
  }
}
# CodeMirror 只保留实际用到的文件（lib + 4 个 mode），其余 addon/mode/theme 不打包
$cmDist = Join-Path $app 'node_modules\codemirror'
if (Test-Path $cmDist) {
  $cmKeep = @(
    'lib\codemirror.js', 'lib\codemirror.css',
    'mode\xml\xml.js', 'mode\javascript\javascript.js',
    'mode\css\css.js', 'mode\htmlmixed\htmlmixed.js',
    'package.json'
  )
  $cmFiles = Get-ChildItem $cmDist -Recurse -File
  foreach ($f in $cmFiles) {
    $rel = $f.FullName.Substring($cmDist.Length + 1)
    if ($cmKeep -notcontains $rel) { Remove-Item $f.FullName -Force }
  }
  Get-ChildItem $cmDist -Recurse -Directory | Where-Object { (Get-ChildItem $_.FullName -Recurse -File | Measure-Object).Count -eq 0 } | Remove-Item -Recurse -Force
}

# AA 库改为外置：不随便携版打包；清理发布目录里可能残留的旧库
foreach ($old in @('aa-lib', 'aa-lib-lite', 'aa-lib-full')) {
  $oldPath = Join-Path $out $old
  if (Test-Path $oldPath) { Write-Host ('==> 移除旧 AA 库：' + $old); Remove-Item $oldPath -Recurse -Force -ErrorAction SilentlyContinue }
}
# 便携版自带一个 ASCII 启动器（--no-sandbox 兼容本机沙箱问题）
@'
@echo off
cd /d "%~dp0"
start "" "NeoGriffon.exe" --no-sandbox
'@ | Set-Content -Path (Join-Path $out '启动NeoGriffon.bat') -Encoding ASCII

@'
NeoGriffon 便携版 v1.31
=====================
双击 NeoGriffon.exe 启动（如果闪退，改用 启动NeoGriffon.bat）。

- 这是一个用现代 Chromium 内核重写的 BlueGriffon 式 HTML 编辑器。
- 本文件夹可整体复制到任意位置/其它电脑（64 位 Windows）运行，无需安装。
- 用户数据保存在 resources\app\.userdata 中，删除该目录即可恢复默认状态。
- 注：本机 Chromium 沙箱初始化会被系统拒绝，因此启动参数带 --no-sandbox。

AA 库（外置，可选）：
- 完整库约 657MB，不随包分发。把库目录（含 index.json、packs、art-sigs.bin、match-index.bin/json）放到
  NeoGriffon.exe 同级并命名为 aa-lib，或点「AA库」窗口里的「选择库目录」指定任意位置。
- 「AA库」支持自建分组：新建分组 → 把 AA 粘贴到新增框 → 点「添加 AA」。
  自建内容保存在 resources\app\.userdata\aa-lib-custom.json。
- 分组和单条 AA 都可以点行尾的 ✎ 重命名。
'@ | Set-Content -Path (Join-Path $out '使用说明.txt') -Encoding UTF8

@'
@echo off
rem Register NeoGriffon as an HTML "Open with" handler (current user; no admin needed)
set "EXE=%~dp0NeoGriffon.exe"
if not exist "%EXE%" (
  echo NeoGriffon.exe not found next to this script.
  pause
  exit /b 1
)
reg add "HKCU\Software\Classes\NeoGriffon.html" /ve /d "NeoGriffon HTML Document" /f >nul
reg add "HKCU\Software\Classes\NeoGriffon.html\DefaultIcon" /ve /d "\"%EXE%\",0" /f >nul
reg add "HKCU\Software\Classes\NeoGriffon.html\shell\open\command" /ve /d "\"%EXE%\" --no-sandbox \"%%1\"" /f >nul
reg add "HKCU\Software\Classes\.html\OpenWithProgids" /v NeoGriffon.html /t REG_NONE /d "" /f >nul
reg add "HKCU\Software\Classes\.htm\OpenWithProgids" /v NeoGriffon.html /t REG_NONE /d "" /f >nul
reg add "HKCU\Software\Classes\Applications\NeoGriffon.exe\shell\open\command" /ve /d "\"%EXE%\" --no-sandbox \"%%1\"" /f >nul
reg add "HKCU\Software\Classes\Applications\NeoGriffon.exe\SupportedTypes" /v .html /f >nul
reg add "HKCU\Software\Classes\Applications\NeoGriffon.exe\SupportedTypes" /v .htm /f >nul
echo.
echo Done. Right-click an .html file, choose "Open with" - NeoGriffon.
echo To make it the default: Open with - Choose another app - NeoGriffon - Always use.
pause
'@ | Set-Content -Path (Join-Path $out '注册文件关联.bat') -Encoding ASCII

@'
@echo off
rem Remove NeoGriffon HTML "Open with" registration (current user)
reg delete "HKCU\Software\Classes\NeoGriffon.html" /f >nul 2>nul
reg delete "HKCU\Software\Classes\.html\OpenWithProgids" /v NeoGriffon.html /f >nul 2>nul
reg delete "HKCU\Software\Classes\.htm\OpenWithProgids" /v NeoGriffon.html /f >nul 2>nul
reg delete "HKCU\Software\Classes\Applications\NeoGriffon.exe" /f >nul 2>nul
echo Removed.
pause
'@ | Set-Content -Path (Join-Path $out '取消文件关联.bat') -Encoding ASCII

Add-Content -Path (Join-Path $out '使用说明.txt') -Encoding UTF8 -Value @'

文件关联（可选）：
- 右键任意 .html/.htm 文件 - 「打开方式」 - NeoGriffon，即可用本编辑器打开；勾选「始终使用」可设为默认。
- 如果「打开方式」列表里没有 NeoGriffon，先运行同目录的「注册文件关联.bat」。
- 程序已运行时再通过文件打开，会在现有窗口里打开该文件。
- 运行「取消文件关联.bat」可移除注册。
'@

$size = (Get-ChildItem $out -Recurse -File | Measure-Object Length -Sum).Sum
Write-Host ('==> 完成：{0}（{1:N0} MB）' -f $newExe, ($size / 1MB))
