# Recreate the first mip level used only by the lightweight invitation page.
# Original game textures and the standalone HTML stay at their full resolution.
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$assets=Join-Path $root 'assets'
Add-Type -AssemblyName System.Drawing
$files=@(Get-ChildItem -LiteralPath $assets -File -Filter '*_1k.jpg' | Sort-Object -Property Name)
if($files.Count -ne 8){throw 'Expected the eight ground textures'}
$codec=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
$param=[System.Drawing.Imaging.EncoderParameters]::new(1)
$param.Param[0]=[System.Drawing.Imaging.EncoderParameter]::new([System.Drawing.Imaging.Encoder]::Quality,[long]80)
$maps=[ordered]@{}
try {
    foreach($file in $files){
        $src=[System.Drawing.Bitmap]::new($file.FullName)
        $mip=[System.Drawing.Bitmap]::new(256,256,[System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $ctx=[System.Drawing.Graphics]::FromImage($mip)
        $out=[System.IO.MemoryStream]::new()
        try {
            $ctx.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $ctx.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::Half
            $ctx.DrawImage($src,0,0,$mip.Width,$mip.Height)
            $mip.Save($out,$codec,$param)
            $maps[$file.Name]=[ordered]@{
                source=(Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
                data=[Convert]::ToBase64String($out.ToArray())
            }
        } finally {
            $out.Dispose()
            $ctx.Dispose()
            $mip.Dispose()
            $src.Dispose()
        }
    }
} finally { $param.Dispose() }
$target=Join-Path $assets 'invite-textures.json'
[System.IO.File]::WriteAllText($target,($maps | ConvertTo-Json -Depth 4 -Compress),[Text.UTF8Encoding]::new($false))
Write-Output ("Prepared "+$files.Count+" mipmaps, "+(Get-Item -LiteralPath $target).Length+" bytes")
