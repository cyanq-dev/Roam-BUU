param([string]$Output="手机试玩.exe")
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$compiler=Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
Push-Location -LiteralPath $root
try {
    $options=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001',"/out:$Output",
        '/win32manifest:desktop\app.manifest','/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll',
        '/reference:desktop\phone\QRCoder.dll','/resource:desktop\phone\QRCoder.dll,QRCoder.dll',
        '/resource:desktop\phone\LICENSE.txt,QRCoder.LICENSE.txt','/win32icon:desktop\campus.ico')
    & $compiler @options desktop\Phone.cs desktop\PlayWindow.cs desktop\RoomBridge.cs desktop\RemoteRoom.cs
    if($LASTEXITCODE -ne 0){throw "Could not build phone preview"}
    Get-FileHash -LiteralPath $Output -Algorithm SHA256
} finally { Pop-Location }
