$ErrorActionPreference = "Continue"
$c2 = "C:\C2Test"
New-Item -ItemType Directory -Force -Path $c2 | Out-Null

$homeDir = $env:USERPROFILE
$desktop = Join-Path $homeDir "Desktop"
$documents = Join-Path $homeDir "Documents"
$downloads = Join-Path $homeDir "Downloads"
foreach ($d in @($desktop, $documents, $downloads)) { New-Item -ItemType Directory -Force -Path $d | Out-Null }

Set-Content -Path (Join-Path $desktop "desktop-note.txt") -Value "Desktop fixture VM" -Encoding ASCII
Set-Content -Path (Join-Path $documents "vm-secret.env") -Value "API_KEY=vm-test-123`nDB_PASSWORD=vm-secret-password" -Encoding ASCII
Set-Content -Path (Join-Path $downloads "download-fixture.json") -Value '{"vm":true,"fixture":42}' -Encoding ASCII

# 6 MiB file with an allowed extension exceeds the collector's 5 MiB limit.
$big = Join-Path $downloads "big.txt"
if (-not (Test-Path $big)) {
    $bytes = New-Object byte[] (6 * 1024 * 1024)
    ([System.Random]::new(42)).NextBytes($bytes)
    [IO.File]::WriteAllBytes($big, $bytes)
}

# More than the 60-file cap to exercise the limit.
$many = Join-Path $downloads "many"
New-Item -ItemType Directory -Force -Path $many | Out-Null
for ($i = 1; $i -le 65; $i++) {
    Set-Content -Path (Join-Path $many ("file{0:D2}.txt" -f $i)) -Value ("fixture file $i") -Encoding ASCII
}

# Dot-directory credential fixtures.
$ssh = Join-Path $homeDir ".ssh"
$aws = Join-Path $homeDir ".aws"
New-Item -ItemType Directory -Force -Path $ssh, $aws | Out-Null
Set-Content -Path (Join-Path $ssh "id_rsa") -Value "-----BEGIN OPENSSH PRIVATE KEY-----`nVmZpY3R1cmVLZXk=`n-----END OPENSSH PRIVATE KEY-----" -Encoding ASCII
Set-Content -Path (Join-Path $aws "credentials") -Value "[default]`naws_access_key_id = AKIAVMFIXTURE`naws_secret_access_key = vm-fixture-secret" -Encoding ASCII

# Run Edge headless once so the browser profile/databases exist.
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (Test-Path $edge) {
    try {
        & $edge --headless=new --disable-gpu --no-first-run --disable-extensions --dump-dom about:blank | Out-Null
    } catch { Write-Output "edge launch failed: $_" }
}

try { Set-Clipboard -Value "VM clipboard fixture 123" } catch { Write-Output "clipboard set failed: $_" }

try { Update-MpSignature -ErrorAction SilentlyContinue } catch { Write-Output "signature update failed: $_" }

Write-Output "=== WHOAMI ==="
whoami
Write-Output "=== OS ==="
(Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber | Format-List | Out-String).Trim()
Write-Output "=== DEFENDER ==="
try {
    Get-MpComputerStatus | Select-Object AMServiceEnabled, RealTimeProtectionEnabled, AntivirusEnabled, AntivirusSignatureVersion, AntivirusSignatureLastUpdated, NISEnabled | Format-List
} catch { Write-Output "defender query failed: $_" }
Write-Output "=== FIXTURES ==="
Get-ChildItem $desktop, $documents, $downloads | Select-Object FullName, Length | Format-Table -AutoSize
Write-Output "SETUP_DONE"
