# NeoGriffon AA 编辑增强 宣传图生成脚本
Add-Type -AssemblyName System.Drawing

$W = 1400
$H = 2120
$out = 'D:\AI研究\BlueGriffon\NeoGriffon\NeoGriffon-AA增强宣传图.png'

function New-RoundPath([int]$x, [int]$y, [int]$w, [int]$h, [int]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

$bmp = New-Object System.Drawing.Bitmap($W, $H)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

$bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(246, 247, 250))
$g.FillRectangle($bg, 0, 0, $W, $H)

# ---------- 顶部 ----------
$topRect = [System.Drawing.Rectangle]::new(0, 0, $W, 320)
$g1 = New-Object System.Drawing.Drawing2D.LinearGradientBrush($topRect, [System.Drawing.Color]::FromArgb(30, 42, 70), [System.Drawing.Color]::FromArgb(45, 74, 120), 0)
$g.FillRectangle($g1, $topRect)

$fTitle = New-Object System.Drawing.Font('Microsoft YaHei', 46, [System.Drawing.FontStyle]::Bold)
$fSub = New-Object System.Drawing.Font('Microsoft YaHei', 17, [System.Drawing.FontStyle]::Regular)
$fSubB = New-Object System.Drawing.Font('Microsoft YaHei', 14, [System.Drawing.FontStyle]::Bold)
$fBody = New-Object System.Drawing.Font('Microsoft YaHei', 14, [System.Drawing.FontStyle]::Regular)
$fCardTitle = New-Object System.Drawing.Font('Microsoft YaHei', 20, [System.Drawing.FontStyle]::Bold)
$fSmall = New-Object System.Drawing.Font('Microsoft YaHei', 11, [System.Drawing.FontStyle]::Regular)
$fAa = New-Object System.Drawing.Font('MS PGothic', 12, [System.Drawing.FontStyle]::Regular)
$fAaLarge = New-Object System.Drawing.Font('MS PGothic', 15, [System.Drawing.FontStyle]::Regular)

$white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$muted = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(180, 196, 228))

$g.DrawString('NeoGriffon', $fTitle, $white, 80, 62)
$g.DrawString('BlueGriffon 3.1 换现代内核  ·  Chromium 156 / Electron 45  ·  AA 编辑增强版（2026-11 更新）', $fSub, $muted, 84, 176)
$g.DrawString('AA 编辑模式  /  注音  /  分割截图  /  一键标准化', $fSubB, (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(120, 160, 230))), 84, 226)

# 右上角徽章
$pill = New-RoundPath 1120 70 200 52 26
$pillBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 214, 64))
$g.FillPath($pillBrush, $pill)
$g.DrawString('本地 · 离线 · 便携', (New-Object System.Drawing.Font('Microsoft YaHei', 12, [System.Drawing.FontStyle]::Bold)), (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(60, 45, 10))), 1148, 86)

# ---------- 卡片 ----------
$cards = @(
  @{
    Title = 'AA 编辑模式'
    Lines = @(
      '进入即自动圈出整页 AA 右侧文字，无需逐行点击',
      '直接原地修改；一行多段文字分别识别，↑/↓ 在圈选间跳转',
      '块级上下文识别：用整块图案判断 AA，不误圈普通正文',
      '矩形拖选、Ctrl+A 只选当前圈、复制只取文字'
    )
    Mock = 'aa'
  },
  @{
    Title = '注音（Ruby）'
    Lines = @(
      '选中文字加日语式注音，浮在文字上方',
      '绝对定位不参与行高计算，AA 行距不变',
      '颜色、字号可自由设置，默认黑色',
      '再次点击可修改，留空即移除'
    )
    Mock = 'ruby'
  },
  @{
    Title = '分割截图'
    Lines = @(
      '横向红线下上分段，左右竖线定宽度（默认右线 1000px）',
      'Ctrl + 滚轮缩放页面，翻页更快',
      '自动等分 / 添加分割线 / 清空',
      '按段自动滚动拼接，导出同宽 PNG'
    )
    Mock = 'shot'
  },
  @{
    Title = '一键标准化'
    Lines = @(
      'MS PGothic 日文 AA 标准字体 + 18px 行距',
      '一键应用，还原日站浏览器的显示效果',
      '行距也可单独微调（例如 18px）',
      '强制字体模式可覆盖页面自带的中文字体'
    )
    Mock = 'standard'
  }
)

$cardY = 380
$cardH = 300
$cardGap = 30
$cardX = 80
$cardW = 1240
$cardBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$borderPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(226, 230, 238), 2)
$accent = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(47, 111, 221))
$dark = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, 48, 66))
$bodyBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(70, 78, 92))

foreach ($card in $cards) {
  $path = New-RoundPath $cardX $cardY $cardW $cardH 18
  $g.FillPath($cardBrush, $path)
  $g.DrawPath($borderPen, $path)

  # 左侧标题条
  $g.FillRectangle($accent, $cardX + 40, $cardY + 44, 6, 34)
  $g.DrawString($card.Title, $fCardTitle, $dark, $cardX + 62, $cardY + 42)

  $ly = $cardY + 110
  foreach ($line in $card.Lines) {
    $g.DrawString('·', $fBody, $accent, $cardX + 60, $ly)
    $g.DrawString($line, $fBody, $bodyBrush, $cardX + 82, $ly)
    $ly += 44
  }

  # ---------- 右侧示意图 ----------
  $mx = $cardX + 840
  $my = $cardY + 80
  $mw = 350
  $mh = 160
  $mockPath = New-RoundPath $mx $my $mw $mh 12
  $mockBg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(250, 250, 252))
  $g.FillPath($mockBg, $mockPath)
  $g.DrawPath($borderPen, $mockPath)

  $art = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(60, 60, 70))
  $yellow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 232, 140))

  switch ($card.Mock) {
    'aa' {
      $g.DrawString('／＼／＼／＼', $fAa, $art, $mx + 22, $my + 30)
      $g.DrawString('／｜＿／｜＿', $fAa, $art, $mx + 22, $my + 52)
      $g.FillRectangle($yellow, $mx + 130, $my + 66, 196, 26)
      $g.DrawString('普通ならできないだろうね。', $fAa, $dark, $mx + 132, $my + 68)
      $g.DrawString('自动圈出 · 原地修改', $fSmall, $bodyBrush, $mx + 22, $my + 112)
    }
    'ruby' {
      $g.DrawString('しゅうえん', (New-Object System.Drawing.Font('MS PGothic', 9)), (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::Black)), $mx + 60, $my + 34)
      $g.DrawString('終焉', (New-Object System.Drawing.Font('MS PGothic', 26, [System.Drawing.FontStyle]::Bold)), $dark, $mx + 56, $my + 66)
      $g.DrawString('浮于上方 · 不改变行距', $fSmall, $bodyBrush, $mx + 22, $my + 124)
    }
    'shot' {
      $grayPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(175, 180, 190), 1)
      # 横向分割线：红色虚线 2px（与程序一致）
      $hPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(230, 103, 103), 2)
      $hPen.DashStyle = [System.Drawing.Drawing2D.DashStyle]::Dash
      # 竖向宽度线：实心红色 3px（与程序一致）
      $vPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(229, 57, 53), 3)
      $segFill = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 246, 214))
      $segPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(225, 195, 120), 1)
      $pageX = $mx + 18
      $pageY = $my + 16
      # 页面
      $g.FillRectangle((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(250, 250, 252))), $pageX, $pageY, 120, 126)
      $g.DrawRectangle($grayPen, $pageX, $pageY, 120, 126)
      # 横向分割线
      $g.DrawLine($hPen, $pageX + 10, $pageY + 42, $pageX + 110, $pageY + 42)
      $g.DrawLine($hPen, $pageX + 10, $pageY + 84, $pageX + 110, $pageY + 84)
      # 竖向宽度线（实线、较粗）
      $g.DrawLine($vPen, $pageX + 10, $pageY, $pageX + 10, $pageY + 126)
      $g.DrawLine($vPen, $pageX + 110, $pageY, $pageX + 110, $pageY + 126)
      # 箭头
      $g.DrawString('→', (New-Object System.Drawing.Font('Microsoft YaHei', 20, [System.Drawing.FontStyle]::Bold)), (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(120, 130, 150))), $mx + 148, $my + 62)
      # 三个导出片段
      $outX = $mx + 196
      for ($si = 0; $si -lt 3; $si++) {
        $sy = $my + 12 + $si * 46
        $g.FillRectangle($segFill, $outX, $sy, 132, 36)
        $g.DrawRectangle($segPen, $outX, $sy, 132, 36)
        $g.DrawString('aa_shot_0' + ($si + 1) + '.png', $fSmall, $dark, $outX + 8, $sy + 10)
      }
      $g.DrawString('红线分段，逐段导出同宽 PNG', $fSmall, $bodyBrush, $mx + 18, $my + 144)
    }
    'ui' {
      # 窗口示意：左侧停靠的样式面板 + 页面区
      $winX = $mx + 24
      $winY = $my + 20
      $g.FillRectangle((New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)), $winX, $winY, 300, 112)
      $g.DrawRectangle((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(180, 185, 195), 1)), $winX, $winY, 300, 112)
      $panelBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(238, 242, 250))
      $g.FillRectangle($panelBrush, $winX, $winY, 78, 112)
      $g.DrawLine((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(200, 206, 218), 1)), $winX + 78, $winY, $winX + 78, $winY + 112)
      $g.DrawString('样式', $fSmall, $dark, $winX + 18, $winY + 10)
      for ($li = 0; $li -lt 4; $li++) {
        $g.DrawLine((New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(205, 212, 226), 1)), $winX + 12, $winY + 34 + $li * 16, $winX + 66, $winY + 34 + $li * 16)
      }
      $g.DrawString('页面', $fSmall, $bodyBrush, $winX + 92, $winY + 10)
      $g.DrawString('Ctrl+Z 撤销    Ctrl+Y 重做', $fSmall, $bodyBrush, $mx + 24, $my + 142)
    }
    'standard' {
      $g.DrawString('MS PGothic', $fAa, $dark, $mx + 26, $my + 30)
      $g.DrawString('font-size: 16px', $fAa, $art, $mx + 26, $my + 56)
      $g.DrawString('line-height: 18px', $fAa, $art, $mx + 26, $my + 80)
      $g.DrawString('还原日站显示，AA 不错位', $fSmall, $bodyBrush, $mx + 22, $my + 122)
    }
  }

  $cardY += $cardH + $cardGap
}

# ---------- 底部 ----------
$footY = 1760
$footRect = [System.Drawing.Rectangle]::new(0, $footY, $W, ($H - $footY))
$footBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30, 42, 70))
$g.FillRectangle($footBrush, $footRect)
$dividerPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(60, 74, 110), 1)
$g.DrawLine($dividerPen, 80, $footY + 24, $W - 80, $footY + 24)

$fFootTitle = New-Object System.Drawing.Font('Microsoft YaHei', 22, [System.Drawing.FontStyle]::Bold)
$fFoot = New-Object System.Drawing.Font('Microsoft YaHei', 14, [System.Drawing.FontStyle]::Regular)
$g.DrawString('为 AA 文本编辑而做的现代化重生', $fFootTitle, $white, 80, $footY + 50)
$g.DrawString('Gecko 55 内核已无法承载现代网页 → 换用 Chromium 156 重建外壳  ·  零构建、源码可读  ·  便携版双击即用', $fFoot, $muted, 80, $footY + 120)
$g.DrawString('AA 识别核心与自动化回归共用同一份代码（aa-core.js）  ·  每次修改后自动跑回归检查', $fFoot, $muted, 80, $footY + 172)
$g.DrawString('NeoGriffon  ·  AA 编辑增强  ·  2026-11', (New-Object System.Drawing.Font('Microsoft YaHei', 12, [System.Drawing.FontStyle]::Bold)), (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(120, 160, 230))), 80, $footY + 250)

$g.Dispose()
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Write-Output ("saved: " + $out + " (" + (Get-Item $out).Length + " bytes)")
