$ErrorActionPreference = "Stop"

$version = "v1.21.4"
$archiveName = "mediamtx_v1.21.4_windows_amd64.zip"
$downloadUrl = "https://github.com/bluenviron/mediamtx/releases/download/$version/$archiveName"
$expectedHash = "835645b2700ffce4d2b6cb04bfa0aadce95335da6dfc0d7c2114e6da585734f8"
$archivePath = Join-Path $env:TEMP $archiveName
$serverPath = Join-Path $PSScriptRoot "mediamtx"

Invoke-WebRequest -Uri $downloadUrl -OutFile $archivePath
$actualHash = (Get-FileHash -LiteralPath $archivePath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actualHash -ne $expectedHash) {
    Remove-Item -LiteralPath $archivePath -Force
    throw "MediaMTX archive SHA-256 verification failed."
}

New-Item -ItemType Directory -Force -Path $serverPath | Out-Null
Expand-Archive -LiteralPath $archivePath -DestinationPath $serverPath -Force
Remove-Item -LiteralPath $archivePath -Force

Write-Host "MediaMTX $version installed and verified in stream_server\mediamtx."
