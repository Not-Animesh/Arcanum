$ErrorActionPreference = "Stop"

$sheetPath = "src/data/learning/sheets/dsa-a2z.json"
$patchPath = ".\dsa-a2z-batch-1-content-patch.json"

if (-not (Test-Path $sheetPath)) { throw "Sheet file not found: $sheetPath" }
if (-not (Test-Path $patchPath)) { throw "Patch file not found: $patchPath" }

$sheet = Get-Content -Raw -Encoding UTF8 $sheetPath | ConvertFrom-Json
$patch = Get-Content -Raw -Encoding UTF8 $patchPath | ConvertFrom-Json

if ($sheet.problems.Count -ne 402) { throw "Expected 402 sheet problems; found $($sheet.problems.Count)." }
if ($patch.problems.Count -ne 50) { throw "Expected 50 patch entries; found $($patch.problems.Count)." }

$backup = "$sheetPath.before-batch-1-content.backup"
Copy-Item $sheetPath $backup -Force

$updated = 0
foreach ($entry in $patch.problems) {
    $target = $sheet.problems | Where-Object { $_.id -eq $entry.id } | Select-Object -First 1
    if (-not $target) { throw "Problem ID not found: $($entry.id)" }
    if ($target.order -ne $entry.order) { throw "Order mismatch for $($entry.id): sheet=$($target.order), patch=$($entry.order)" }

    # Keep the catalogue URL as the reference, but record that the authored content is independent.
    $entry.content.source.url = $target.url
    $target.content = $entry.content
    $updated++
}

$json = ConvertTo-Json -InputObject $sheet -Depth 100
[System.IO.File]::WriteAllText((Resolve-Path $sheetPath).Path, $json, [System.Text.UTF8Encoding]::new($false))

Write-Host "Updated content: $updated / 50" -ForegroundColor Green
Write-Host "Backup: $backup"
Write-Host "The other 352 problems and all catalogue metadata were preserved."
