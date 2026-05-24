Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
$screenshots = Join-Path $root "screenshots"
$output = Join-Path $root "upwork-assets"
New-Item -ItemType Directory -Force -Path $output | Out-Null

function New-Canvas {
  param([int] $Width = 1000, [int] $Height = 750)

  $bitmap = New-Object System.Drawing.Bitmap($Width, $Height)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
  $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml("#EEF1F5"))

  return @{ Bitmap = $bitmap; Graphics = $graphics }
}

function Draw-Text {
  param(
    [System.Drawing.Graphics] $Graphics,
    [string] $Text,
    [int] $X,
    [int] $Y,
    [int] $Size,
    [string] $Color,
    [System.Drawing.FontStyle] $Style = [System.Drawing.FontStyle]::Regular
  )

  $font = New-Object System.Drawing.Font("Segoe UI", $Size, $Style, [System.Drawing.GraphicsUnit]::Pixel)
  $brush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($Color))
  $Graphics.DrawString($Text, $font, $brush, $X, $Y)
  $brush.Dispose()
  $font.Dispose()
}

function Draw-Pill {
  param(
    [System.Drawing.Graphics] $Graphics,
    [string] $Text,
    [int] $X,
    [int] $Y,
    [int] $Width,
    [string] $Fill,
    [string] $TextColor
  )

  $rect = New-Object System.Drawing.Rectangle($X, $Y, $Width, 34)
  $brush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml($Fill))
  $pen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml("#D8E1E8"), 1)
  $Graphics.FillRectangle($brush, $rect)
  $Graphics.DrawRectangle($pen, $rect)
  Draw-Text -Graphics $Graphics -Text $Text -X ($X + 13) -Y ($Y + 7) -Size 14 -Color $TextColor -Style ([System.Drawing.FontStyle]::Bold)
  $pen.Dispose()
  $brush.Dispose()
}

function Draw-FitImage {
  param(
    [System.Drawing.Graphics] $Graphics,
    [string] $Source,
    [int] $X,
    [int] $Y,
    [int] $MaxWidth,
    [int] $MaxHeight
  )

  $image = [System.Drawing.Image]::FromFile((Resolve-Path $Source))
  try {
    $scale = [Math]::Min($MaxWidth / $image.Width, $MaxHeight / $image.Height)
    $width = [int] [Math]::Round($image.Width * $scale)
    $height = [int] [Math]::Round($image.Height * $scale)
    $target = New-Object System.Drawing.Rectangle($X, $Y, $width, $height)
    $Graphics.DrawImage($image, $target)
  }
  finally {
    $image.Dispose()
  }
}

function Save-Asset {
  param(
    [System.Drawing.Bitmap] $Bitmap,
    [System.Drawing.Graphics] $Graphics,
    [string] $Path
  )

  $Graphics.Dispose()
  $Bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $Bitmap.Dispose()
}

function New-DesktopAsset {
  param(
    [string] $Source,
    [string] $Destination,
    [string] $Title,
    [string] $Subtitle
  )

  $canvas = New-Canvas
  $g = $canvas.Graphics
  $headerBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $g.FillRectangle($headerBrush, 0, 0, 1000, 118)
  $headerBrush.Dispose()
  Draw-Text -Graphics $g -Text $Title -X 28 -Y 24 -Size 30 -Color "#172026" -Style ([System.Drawing.FontStyle]::Bold)
  Draw-Text -Graphics $g -Text $Subtitle -X 30 -Y 65 -Size 16 -Color "#536371"
  Draw-Pill -Graphics $g -Text "Source-aware answers" -X 635 -Y 34 -Width 160 -Fill "#F7F9FB" -TextColor "#172026"
  Draw-Pill -Graphics $g -Text "Mock AI safe" -X 812 -Y 34 -Width 130 -Fill "#F7F9FB" -TextColor "#172026"
  Draw-FitImage -Graphics $g -Source $Source -X 20 -Y 132 -MaxWidth 960 -MaxHeight 600
  Save-Asset -Bitmap $canvas.Bitmap -Graphics $g -Path $Destination
}

function New-MobileAsset {
  param(
    [string] $Source,
    [string] $Destination
  )

  $canvas = New-Canvas
  $g = $canvas.Graphics
  $leftBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
  $g.FillRectangle($leftBrush, 0, 0, 1000, 750)
  $leftBrush.Dispose()

  Draw-Text -Graphics $g -Text "Mobile Chat Experience" -X 58 -Y 78 -Size 34 -Color "#172026" -Style ([System.Drawing.FontStyle]::Bold)
  Draw-Text -Graphics $g -Text "Responsive support assistant with cited answers," -X 60 -Y 132 -Size 19 -Color "#45535F"
  Draw-Text -Graphics $g -Text "confidence score, and recommended next action." -X 60 -Y 160 -Size 19 -Color "#45535F"
  Draw-Pill -Graphics $g -Text "Customer support" -X 60 -Y 224 -Width 150 -Fill "#EAF7F2" -TextColor "#11614E"
  Draw-Pill -Graphics $g -Text "Internal Q&A" -X 226 -Y 224 -Width 124 -Fill "#E8F1FA" -TextColor "#245B86"
  Draw-Pill -Graphics $g -Text "Document assistant" -X 366 -Y 224 -Width 162 -Fill "#FFF0CF" -TextColor "#80521B"
  Draw-Text -Graphics $g -Text "Real project options:" -X 60 -Y 322 -Size 20 -Color "#172026" -Style ([System.Drawing.FontStyle]::Bold)
  Draw-Text -Graphics $g -Text "OpenAI API integration" -X 86 -Y 372 -Size 18 -Color "#34434F"
  Draw-Text -Graphics $g -Text "Vector search over business documents" -X 86 -Y 414 -Size 18 -Color "#34434F"
  Draw-Text -Graphics $g -Text "Slack, CRM, or ticket escalation" -X 86 -Y 456 -Size 18 -Color "#34434F"
  Draw-Text -Graphics $g -Text "Admin knowledge base management" -X 86 -Y 498 -Size 18 -Color "#34434F"

  $phoneShadow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(45, 23, 32, 38))
  $g.FillRectangle($phoneShadow, 640, 52, 324, 660)
  $phoneShadow.Dispose()
  $phoneFrame = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml("#172026"))
  $g.FillRectangle($phoneFrame, 625, 38, 324, 660)
  $phoneFrame.Dispose()
  Draw-FitImage -Graphics $g -Source $Source -X 637 -Y 52 -MaxWidth 300 -MaxHeight 636

  Save-Asset -Bitmap $canvas.Bitmap -Graphics $g -Path $Destination
}

New-DesktopAsset `
  -Source (Join-Path $screenshots "desktop-answer.png") `
  -Destination (Join-Path $output "01-cover-ai-knowledge-base-chatbot.png") `
  -Title "AI Knowledge Base Chatbot" `
  -Subtitle "Customer support assistant with grounded answers, sources, confidence, and next action."

New-DesktopAsset `
  -Source (Join-Path $screenshots "desktop.png") `
  -Destination (Join-Path $output "02-knowledge-base-admin-content.png") `
  -Title "Knowledge Base Management" `
  -Subtitle "Sample support, billing, product, and operations documents prepared for assistant Q&A."

New-DesktopAsset `
  -Source (Join-Path $screenshots "desktop-answer.png") `
  -Destination (Join-Path $output "03-chat-answer-with-sources.png") `
  -Title "Chat Answer With Sources" `
  -Subtitle "The assistant answers from retrieved content and shows confidence plus recommended action."

New-MobileAsset `
  -Source (Join-Path $screenshots "mobile-answer.png") `
  -Destination (Join-Path $output "04-mobile-responsive-chat.png")

Write-Host "Created Upwork assets in $output"
