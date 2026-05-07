Add-Type -AssemblyName System.Drawing

$size = 256
$bitmap = New-Object System.Drawing.Bitmap($size, $size)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

# 背景色（绿色）
$bgBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(76, 175, 80))
$graphics.FillEllipse($bgBrush, 16, 16, 224, 224)

# 卫星天线中心
$centerBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
$graphics.FillEllipse($centerBrush, 96, 96, 64, 64)

# 信号波纹
$pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, 8)
$graphics.DrawArc($pen, 56, 56, 144, 144, -60, 120)
$graphics.DrawArc($pen, 32, 32, 192, 192, -60, 120)
$graphics.DrawArc($pen, 8, 8, 240, 240, -60, 120)

# 绘制 "S" 字母
$font = New-Object System.Drawing.Font("Arial", 28, [System.Drawing.FontStyle]::Bold)
$whiteBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(76, 175, 80))
$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = [System.Drawing.StringAlignment]::Center
$sf.LineAlignment = [System.Drawing.StringAlignment]::Center
$rect = New-Object System.Drawing.RectangleF(96, 96, 64, 64)
$graphics.DrawString("S", $font, $whiteBrush, $rect, $sf)

# 保存为 PNG
$bitmap.Save("d:\shareTool\client\build\icon.png", [System.Drawing.Imaging.ImageFormat]::Png)

# 清理
$graphics.Dispose()
$bitmap.Dispose()

Write-Host "Icon created successfully!"
