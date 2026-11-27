# Chrome Web Store paketi: sadece eklenti dosyalarını dist/ altına ZIP'ler.
# Çalıştırma: powershell -ExecutionPolicy Bypass -File pack.ps1
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = $PSScriptRoot

# Pakete girecekler (izin listesi). design/, CLAUDE.md, PRIVACY.md, pack.ps1, .git, dist/ girmez.
$include = @(
  "manifest.json",
  "background.js",
  "content.js",
  "content.css",
  "storage.js",
  "popup",
  "options",
  "common",
  "icons",
  "fonts",
  "_locales"
)

# Sürüm manifest.json'dan okunur
$version = (Get-Content (Join-Path $root "manifest.json") -Raw -Encoding UTF8 | ConvertFrom-Json).version
$distDir = Join-Path $root "dist"
New-Item -ItemType Directory -Force $distDir | Out-Null
$zipPath = Join-Path $distDir "video-resumer-$version.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

$zip = [System.IO.Compression.ZipFile]::Open($zipPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($item in $include) {
    $full = Join-Path $root $item
    if (-not (Test-Path $full)) { throw "Eksik dosya: $item" }
    if ((Get-Item $full).PSIsContainer) {
      $files = Get-ChildItem $full -Recurse -File
    } else {
      $files = @(Get-Item $full)
    }
    foreach ($file in $files) {
      # Compress-Archive ters bölü yazar; mağaza için yollar "/" ile yazılır
      $entry = $file.FullName.Substring($root.Length + 1).Replace("\", "/")
      [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
        $zip, $file.FullName, $entry, [System.IO.Compression.CompressionLevel]::Optimal
      ) | Out-Null
    }
  }
} finally {
  $zip.Dispose()
}

Write-Host "Hazır: dist\video-resumer-$version.zip"
