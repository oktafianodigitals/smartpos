# SmartPos - setup.ps1
# Clean rebuild script untuk Windows
# Jalankan di folder smartpos: .\setup.ps1

$ErrorActionPreference = "Continue"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "   SmartPos - Clean Build Setup         " -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Cek prasyarat
$cordovaVer = (cordova --version 2>$null)
if (-not $cordovaVer) {
    Write-Host "[ERROR] Cordova tidak ditemukan." -ForegroundColor Red
    Write-Host "        Install: npm install -g cordova" -ForegroundColor Yellow
    exit 1
}
Write-Host "[OK] Cordova: $cordovaVer" -ForegroundColor Green

# Step 1: Bersihkan state lama
Write-Host ""
Write-Host "[1/5] Membersihkan platform dan plugin lama..." -ForegroundColor Yellow

if (Test-Path "platforms") {
    Remove-Item "platforms" -Recurse -Force
    Write-Host "      Folder platforms/ dihapus" -ForegroundColor DarkGray
}
if (Test-Path "plugins") {
    Remove-Item "plugins" -Recurse -Force
    Write-Host "      Folder plugins/ dihapus" -ForegroundColor DarkGray
}
Write-Host "[OK] State lama dibersihkan" -ForegroundColor Green

# Step 2: Tambah platform Android
Write-Host ""
Write-Host "[2/5] Menambah platform Android..." -ForegroundColor Yellow
cordova platform add android
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Gagal menambah platform Android" -ForegroundColor Red
    exit 1
}
Write-Host "[OK] Platform Android ditambahkan" -ForegroundColor Green

# Step 3: Install plugins
Write-Host ""
Write-Host "[3/5] Install plugins..." -ForegroundColor Yellow

Write-Host "      cordova-plugin-file..." -ForegroundColor DarkGray
cordova plugin add cordova-plugin-file
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Gagal install cordova-plugin-file" -ForegroundColor Red
    exit 1
}

Write-Host "      cordova-sqlite-storage..." -ForegroundColor DarkGray
cordova plugin add cordova-sqlite-storage
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Gagal install cordova-sqlite-storage" -ForegroundColor Red
    exit 1
}

Write-Host "[OK] Semua plugin terinstall" -ForegroundColor Green

# Step 4: Patch compileSdkVersion
Write-Host ""
Write-Host "[4/5] Patch compileSdkVersion ke 36..." -ForegroundColor Yellow

$filesToPatch = @(
    "platforms\android\app\build.gradle",
    "platforms\android\CordovaLib\build.gradle"
)

foreach ($f in $filesToPatch) {
    if (Test-Path $f) {
        $txt = Get-Content $f -Raw -Encoding UTF8
        $new = $txt `
            -replace '(?m)compileSdkVersion\s+\d+', 'compileSdkVersion 36' `
            -replace '(?m)compileSdk\s*=\s*\d+',    'compileSdk = 36'
        if ($new -ne $txt) {
            [System.IO.File]::WriteAllText((Resolve-Path $f), $new)
            Write-Host "      Patched: $f" -ForegroundColor DarkGray
        }
    }
}
Write-Host "[OK] compileSdkVersion di-patch ke 36" -ForegroundColor Green

# Step 5: Build
Write-Host ""
Write-Host "[5/5] Build Android APK..." -ForegroundColor Yellow
cordova build android

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "   BUILD BERHASIL!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    $apkPath = "platforms\android\app\build\outputs\apk\debug\app-debug.apk"
    if (Test-Path $apkPath) {
        $size = [math]::Round((Get-Item $apkPath).Length / 1MB, 2)
        Write-Host "   APK : $apkPath" -ForegroundColor Cyan
        Write-Host "   Size: $size MB" -ForegroundColor Cyan
    }
} else {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "   BUILD GAGAL - lihat error di atas" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "Coba patch manual:" -ForegroundColor Yellow
    Write-Host "  1. Buka: platforms\android\app\build.gradle" -ForegroundColor White
    Write-Host "  2. Cari: compileSdkVersion XX" -ForegroundColor White
    Write-Host "  3. Ganti: compileSdkVersion 36" -ForegroundColor White
    Write-Host "  4. Ulangi untuk: platforms\android\CordovaLib\build.gradle" -ForegroundColor White
    Write-Host "  5. Jalankan: cordova build android" -ForegroundColor White
}
cordova run android