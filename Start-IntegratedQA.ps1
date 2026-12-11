param(
    [string]$CoreRoot = "C:\Sec 3\Sec-project-brain-readonly-viewer",
    [string]$Python = "C:\Sec 3\Sec\.venv\Scripts\python.exe",
    [string]$Shop50 = "$env:USERPROFILE\shop50-stage-2.1",
    [int]$Port = 3002,
    [switch]$Install
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$expectedCore = '707c64d0ab67ce0e815b9235482ae13e20dff12b'
$expectedShop = 'b82db17f07713b3af9f81116ac3ce7c8ade8fcd8'
foreach ($p in @($CoreRoot,$Python,$Shop50)) {
    if (-not (Test-Path -LiteralPath $p)) { throw "Required path not found: $p" }
}
$CoreRoot = (Resolve-Path -LiteralPath $CoreRoot).Path
$Python = (Resolve-Path -LiteralPath $Python).Path
$Shop50 = (Resolve-Path -LiteralPath $Shop50).Path
$head = git -C $CoreRoot rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or "$head".Trim() -ne $expectedCore) { throw "Unexpected SEC core commit" }
git -C $CoreRoot diff --quiet
if ($LASTEXITCODE -ne 0) { throw "SEC has modified tracked files" }
git -C $CoreRoot diff --cached --quiet
if ($LASTEXITCODE -ne 0) { throw "SEC has staged changes" }
$shopHead = git -C $Shop50 rev-parse HEAD
if ($LASTEXITCODE -ne 0 -or "$shopHead".Trim() -ne $expectedShop) { throw "Unexpected Shop50 commit" }
if ($Install) { & "$PSScriptRoot\Install-QA.ps1" -InstallOnly }
$env:SEC_QA_BRAIN_VIEW = $null
$base = Join-Path $env:LOCALAPPDATA 'SEC-QA\brain-runs'
New-Item -ItemType Directory -Force -Path $base | Out-Null
$run = Join-Path $base ([guid]::NewGuid().ToString('N'))
Push-Location -LiteralPath $CoreRoot
try {
    Write-Host "=== OFFLINE PROJECT BRAIN ==="
    & $Python -E -s -B -m orchestrator.main project-brain --target $Shop50 --ref $expectedShop --workdir $run --profile balanced
    if ($LASTEXITCODE -ne 0) { throw "Project Brain failed" }
    Write-Host "=== CORE VIEW INTEGRITY ==="
    $raw = & $Python -E -s -B -m orchestrator.project_brain.viewer --run $run --check
    if ($LASTEXITCODE -ne 0) { throw "Project Brain verification failed" }
    $view = ($raw -join "`n") | ConvertFrom-Json
    if ($view.commit -ne $expectedShop -or $view.snapshot -ne '325f90a09d069e8845edbf1a85e2f1ed46b26940baa571c6b88d37131a9b9928') { throw "Unexpected verified snapshot" }
    $env:SEC_QA_BRAIN_VIEW = ([ordered]@{
        coreCommit = $expectedCore
        verifiedAt = [DateTime]::UtcNow.ToString('o')
        view = $view
    } | ConvertTo-Json -Depth 8 -Compress)
    Write-Host "PROJECT BRAIN VERIFIED: $($view.indexed)/$($view.files)"
    Write-Host "RUN DIRECTORY: $run"
}
finally { Pop-Location }
& "$PSScriptRoot\Start-QA.ps1" -Shop50 $Shop50 -Port $Port
