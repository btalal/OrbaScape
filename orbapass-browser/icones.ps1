# Icônes d'OrbaPass-Browser à partir de l'anneau Orba (une pastille distingue les états).
Add-Type -AssemblyName System.Drawing
$root = $PSScriptRoot
$anneau = [Drawing.Image]::FromFile((Resolve-Path "$root\assets\logo.png"))
New-Item -ItemType Directory -Force "$root\icones" | Out-Null
function Save-Icone($name, $size, $badge, $grey) {
    $bmp = New-Object Drawing.Bitmap($size, $size)
    $g = [Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = 'HighQualityBicubic'; $g.SmoothingMode = 'AntiAlias'; $g.PixelOffsetMode = 'HighQuality'
    $attr = New-Object Drawing.Imaging.ImageAttributes
    if ($grey) { $m = New-Object Drawing.Imaging.ColorMatrix; $m.Matrix33 = 0.4; $attr.SetColorMatrix($m) }
    $g.DrawImage($anneau, (New-Object Drawing.Rectangle(0, 0, $size, $size)), 0, 0, $anneau.Width, $anneau.Height, 'Pixel', $attr)
    if ($badge) {
        $d = [int]($size * 0.46)
        $g.FillEllipse((New-Object Drawing.SolidBrush([Drawing.ColorTranslator]::FromHtml($badge))), $size - $d, $size - $d, $d - 1, $d - 1)
    }
    $g.Dispose(); $bmp.Save("$root\icones\$name.png", [Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
}
foreach ($s in 16, 18, 19, 32, 36, 38, 48, 64, 96, 128) { Save-Icone "orba_$s" $s $null $false }
Save-Icone 'icon_normal' 64 $null $false
Save-Icone 'icon_dark' 64 $null $false
Save-Icone 'icon_bang' 64 '#A64DFF' $false
Save-Icone 'icon_cross' 64 '#FF5C93' $true
Save-Icone 'icon_locked' 64 '#FF5C93' $false
$anneau.Dispose()
