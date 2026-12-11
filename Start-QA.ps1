param(
    [string]$Shop50 = "$env:USERPROFILE\shop50-stage-2.1",
    [int]$Port = 3001
)
$ErrorActionPreference = 'Stop'
$env:NEXT_TELEMETRY_DISABLED = '1'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath $Shop50 -PathType Container)) { throw "Shop50 folder not found" }
$commit = git -C $Shop50 rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or "$commit".Trim() -ne 'b82db17f07713b3af9f81116ac3ce7c8ade8fcd8') { throw "Unexpected Shop50 commit" }
docker info --format '{{.ServerVersion}}'
if ($LASTEXITCODE -ne 0) { throw "Start Docker Desktop first" }
if (-not (Test-Path -LiteralPath '.next\BUILD_ID')) { throw "Run npm.cmd ci and npm.cmd run build first" }
$env:SEC_SHOP50_REPO = (Resolve-Path -LiteralPath $Shop50).Path
Write-Host "QA: http://127.0.0.1:$Port/qa"
& npm.cmd run start -- --hostname 127.0.0.1 --port $Port
if ($LASTEXITCODE -ne 0) { throw "QA startup failed" }
