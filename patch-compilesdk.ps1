# SmartPos - patch-compilesdk.ps1
# Patch compileSdkVersion ke 36 pada file build.gradle
# Jalankan SETELAH cordova platform add android

param(
    [int]$TargetSdk = 36
)

Write-Host "Patching compileSdkVersion ke $TargetSdk ..." -ForegroundColor Yellow

$files = @(
    "platforms\android\app\build.gradle",
    "platforms\android\CordovaLib\build.gradle",
    "platforms\android\build.gradle"
)

$patched = 0
foreach ($file in $files) {
    if (Test-Path $file) {
        $content = Get-Content $file -Raw -Encoding UTF8
        $newContent = $content `
            -replace '(?m)compileSdkVersion\s+\d+', "compileSdkVersion $TargetSdk" `
            -replace '(?m)compileSdk\s*=\s*\d+',    "compileSdk = $TargetSdk"
        if ($newContent -ne $content) {
            [System.IO.File]::WriteAllText((Resolve-Path $file), $newContent)
            Write-Host "  Patched: $file" -ForegroundColor Green
            $patched++
        } else {
            Write-Host "  Tidak ada perubahan: $file" -ForegroundColor DarkGray
        }
    }
}

if ($patched -gt 0) {
    Write-Host ""
    Write-Host "Selesai! $patched file diubah." -ForegroundColor Green
    Write-Host "Sekarang jalankan: cordova build android" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "Tidak ada file yang dipatch." -ForegroundColor DarkYellow
    Write-Host "Pastikan sudah menjalankan: cordova platform add android" -ForegroundColor Yellow
}
