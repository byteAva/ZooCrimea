# ZooKrym project ZIP packer for Windows PowerShell 5.1 and PowerShell 7.
# This script uses ASCII only so legacy Windows code pages cannot corrupt it.
# Output: archives/zoocrim_v_<number>.zip, with an incrementing version.
# Secrets, dependencies, build artifacts, and previous archives are excluded.
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts\pack.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\pack.ps1 -OutDir C:\Releases

param(
    [string]$OutDir = ""
)

$ErrorActionPreference = "Stop"

$RootDir = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot "..")).ProviderPath
if ([string]::IsNullOrWhiteSpace($OutDir)) {
    $OutDir = Join-Path $RootDir "archives"
}
$OutDir = [System.IO.Path]::GetFullPath($OutDir)
$VersionFile = Join-Path $RootDir ".archive-version"
$ExcludedDirs = @(
    "node_modules", ".next", ".git", "out", "build", "dist",
    "backups", "archives", ".turbo", "coverage"
)
$Separators = [char[]]@([char]92, [char]47)

function Get-MaxArchiveVersion {
    param([string]$Dir)

    $max = 0
    if (Test-Path -LiteralPath $Dir -PathType Container) {
        foreach ($file in (Get-ChildItem -LiteralPath $Dir -File -Force)) {
            if ($file.Name -match '^zoocrim_v_(\d+)\.(zip|tar\.gz)$') {
                $number = 0
                if ([int]::TryParse($Matches[1], [ref]$number) -and $number -gt $max) {
                    $max = $number
                }
            }
        }
    }
    return $max
}

$savedVersion = 0
if (Test-Path -LiteralPath $VersionFile -PathType Leaf) {
    $raw = [System.IO.File]::ReadAllText($VersionFile).Trim()
    $parsed = 0
    if ([int]::TryParse($raw, [ref]$parsed) -and $parsed -ge 0) {
        $savedVersion = $parsed
    }
}

$rootMax = Get-MaxArchiveVersion -Dir $RootDir
$outMax = Get-MaxArchiveVersion -Dir $OutDir
$nextVersion = (@($savedVersion, $rootMax, $outMax) | Measure-Object -Maximum).Maximum + 1
$archiveName = "zoocrim_v_${nextVersion}.zip"
[System.IO.Directory]::CreateDirectory($OutDir) | Out-Null
$archivePath = Join-Path $OutDir $archiveName

$stagingDir = Join-Path ([System.IO.Path]::GetTempPath()) ("zoocrim_pack_" + [guid]::NewGuid().ToString("N"))
[System.IO.Directory]::CreateDirectory($stagingDir) | Out-Null
$archiveCreated = $false
$archiveComplete = $false

try {
    $fileCount = 0
    $queue = New-Object 'System.Collections.Generic.Queue[string]'
    $queue.Enqueue($RootDir)
    $normalizedOutDir = $OutDir.TrimEnd($Separators)

    while ($queue.Count -gt 0) {
        $current = $queue.Dequeue()
        foreach ($item in (Get-ChildItem -LiteralPath $current -Force)) {
            $name = $item.Name

            # Do not follow symbolic links or Windows junctions outside the project.
            if (($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) -ne 0) {
                continue
            }

            if ($item.PSIsContainer) {
                if ($ExcludedDirs -icontains $name) { continue }
                if ([string]::Equals($item.FullName.TrimEnd($Separators), $normalizedOutDir, [System.StringComparison]::OrdinalIgnoreCase)) { continue }
                $queue.Enqueue($item.FullName)
                continue
            }

            if ($name -ieq ".env" -or $name -ilike ".env.*") { continue }
            if ($name -ieq ".DS_Store" -or $name -ieq "Thumbs.db") { continue }
            if ($name -ilike "*.log" -or $name -ilike "*.tsbuildinfo") { continue }
            if ($name -match '^zoocrim_v_(\d+)\.(zip|tar\.gz)$') { continue }
            if ($name -ieq ".archive-version") { continue }

            $relativePath = $item.FullName.Substring($RootDir.Length).TrimStart($Separators)
            $destination = Join-Path $stagingDir $relativePath
            $destinationDir = Split-Path -Parent $destination
            [System.IO.Directory]::CreateDirectory($destinationDir) | Out-Null
            Copy-Item -LiteralPath $item.FullName -Destination $destination -Force
            $fileCount++
        }
    }

    # Embed the new counter so a later pack continues after this version.
    [System.IO.File]::WriteAllText((Join-Path $stagingDir ".archive-version"), "$nextVersion`n", [System.Text.Encoding]::ASCII)
    $fileCount++

    if (Test-Path -LiteralPath $archivePath) {
        throw "Archive already exists; no file was overwritten: $archivePath"
    }
    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::Open($archivePath, [System.IO.Compression.ZipArchiveMode]::Create)
    $archiveCreated = $true
    try {
        foreach ($file in (Get-ChildItem -LiteralPath $stagingDir -Recurse -File -Force)) {
            $entryName = $file.FullName.Substring($stagingDir.Length).TrimStart($Separators).Replace([char]92, [char]47)
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $zip,
                $file.FullName,
                $entryName,
                [System.IO.Compression.CompressionLevel]::Optimal
            ) | Out-Null
        }
    }
    finally {
        $zip.Dispose()
    }
    $archiveComplete = $true

    # Only update the project counter after the ZIP has been completed.
    [System.IO.File]::WriteAllText($VersionFile, "$nextVersion`n", [System.Text.Encoding]::ASCII)
    $sizeMb = [math]::Round((Get-Item -LiteralPath $archivePath).Length / 1MB, 2)
    Write-Host "Archive created: $archivePath" -ForegroundColor Green
    Write-Host "Version: v$nextVersion | Files: $fileCount | Size: $sizeMb MB"
}
catch {
    if ($archiveCreated -and -not $archiveComplete) {
        Remove-Item -LiteralPath $archivePath -Force -ErrorAction SilentlyContinue
    }
    throw
}
finally {
    if (Test-Path -LiteralPath $stagingDir) {
        Remove-Item -LiteralPath $stagingDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
