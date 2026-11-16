$ErrorActionPreference = "Stop"

$serverPath = Join-Path $PSScriptRoot "mediamtx"
$executablePath = Join-Path $serverPath "mediamtx.exe"
$configPath = Join-Path $PSScriptRoot "mediamtx.yml"

if (!(Test-Path $executablePath)) {
    throw "Run .\stream_server\setup-mediamtx.ps1 first."
}
if (!(Test-Path $configPath)) {
    throw "MediaMTX configuration was not found."
}

Write-Host "Starting local RTMP/HLS server. Press Ctrl+C in this window to stop it."
& $executablePath $configPath
