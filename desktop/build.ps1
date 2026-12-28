param([string]$Output="联大漫游.exe")
$ErrorActionPreference="Stop"
$root=Split-Path -Parent $PSScriptRoot
$compiler=Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
Push-Location -LiteralPath $root
try {
    $options=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001',"/out:$Output",
        '/win32manifest:desktop\app.manifest','/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll',
        '/reference:desktop\runtime\Microsoft.Web.WebView2.Core.dll',
        '/reference:desktop\runtime\Microsoft.Web.WebView2.WinForms.dll')
    if(Test-Path -LiteralPath desktop\campus.ico){$options+='/win32icon:desktop\campus.ico'}
    & $compiler @options desktop\Campus.cs
    if($LASTEXITCODE -ne 0){throw "Could not build launcher"}
    Get-FileHash -LiteralPath $Output -Algorithm SHA256
} finally { Pop-Location }
