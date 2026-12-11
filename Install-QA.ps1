param(
    [string]$Shop50 = "$env:USERPROFILE\shop50-stage-2.1",
    [int]$Port = 3001,
    [switch]$InstallOnly
)
$ErrorActionPreference = 'Stop'
$env:NEXT_TELEMETRY_DISABLED = '1'
Set-Location -LiteralPath $PSScriptRoot
$node = & node.exe -p "process.versions.node"
if ($LASTEXITCODE -ne 0 -or [int]($node.Split('.')[0]) -lt 24) { throw "Install Node.js 24 or newer" }
& npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw "Dependency installation failed" }
& npm.cmd run test:qa
if ($LASTEXITCODE -ne 0) { throw "QA unit tests failed" }
& npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw "Production build failed" }
if (-not $InstallOnly) { & "$PSScriptRoot\Start-QA.ps1" -Shop50 $Shop50 -Port $Port }
