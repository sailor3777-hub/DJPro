# Собирает DJPro.apk из папки app. Нужны только Android SDK и JDK, интернет не нужен.
param([string]$Sdk = $env:ANDROID_HOME, [string]$Jdk = $env:JAVA_HOME, [int]$Code = 3, [string]$Name = '1.1.0')
$ErrorActionPreference = 'Stop'
if (-not $Sdk -or -not $Jdk) { throw 'Укажи -Sdk и -Jdk или задай ANDROID_HOME и JAVA_HOME' }
$here = $PSScriptRoot; $proj = Split-Path $here
$bt = Join-Path $Sdk 'build-tools\37.0.0'; $jar = Join-Path $Sdk 'platforms\android-37.0\android.jar'
$env:JAVA_HOME = $Jdk; $env:PATH = "$Jdk\bin;$env:PATH"
$out = Join-Path $here 'build'
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force "$out\assets\app\demo", "$out\gen", "$out\classes", "$out\dex" | Out-Null

function Invoke-Tool([string]$exe, [string[]]$a) {
    & $exe @a
    if ($LASTEXITCODE -ne 0) { throw "$(Split-Path $exe -Leaf): код $LASTEXITCODE" }
}

Copy-Item "$proj\app\*" "$out\assets\app" -Recurse -Force
Copy-Item "$here\demo\*.flac" "$out\assets\app\demo"

Invoke-Tool "$bt\aapt2.exe" @('compile', '--dir', "$here\res", '-o', "$out\res.zip")
Invoke-Tool "$bt\aapt2.exe" @('link', '-o', "$out\base.apk", '-I', $jar, '--manifest', "$here\AndroidManifest.xml",
    '--java', "$out\gen", '--min-sdk-version', '29', '--target-sdk-version', '35', '--version-code', "$Code", '--version-name', $Name, "$out\res.zip")
$src = @(Get-ChildItem "$here\src", "$out\gen" -Recurse -Filter *.java | ForEach-Object FullName)
Invoke-Tool "$Jdk\bin\javac.exe" (@('-encoding', 'UTF-8', '--release', '11', '-Xlint:-options', '-classpath', $jar, '-d', "$out\classes") + $src)
$cls = @(Get-ChildItem "$out\classes" -Recurse -Filter *.class | ForEach-Object FullName)
Invoke-Tool "$bt\d8.bat" (@('--release', '--min-api', '29', '--lib', $jar, '--output', "$out\dex") + $cls)
# Не через aapt2 -A: на Windows он пишет пути с обратной чертой, и Android таких файлов не находит
Invoke-Tool "$Jdk\bin\jar.exe" @('uf', "$out\base.apk", '-C', "$out\dex", 'classes.dex', '-C', $out, 'assets')
Invoke-Tool "$bt\zipalign.exe" @('-f', '4', "$out\base.apk", "$out\aligned.apk")

# Ключ подписи создаётся один раз. С другим ключом телефон не примет обновление поверх старой версии
$ks = "$here\djpro.keystore"; $pwFile = "$here\keystore-password.txt"
if (-not (Test-Path $ks)) {
    $pw = [guid]::NewGuid().ToString('N'); [IO.File]::WriteAllText($pwFile, $pw)
    Invoke-Tool "$Jdk\bin\keytool.exe" @('-genkeypair', '-keystore', $ks, '-storetype', 'PKCS12', '-alias', 'djpro', '-keyalg', 'RSA', '-keysize', '3072',
        '-validity', '20000', '-dname', 'CN=DJPro', '-storepass:file', $pwFile)
}
Invoke-Tool "$bt\apksigner.bat" @('sign', '--ks', $ks, '--ks-key-alias', 'djpro', '--ks-pass', "file:$pwFile", '--out', "$proj\DJPro.apk", "$out\aligned.apk")
Invoke-Tool "$bt\apksigner.bat" @('verify', '--verbose', '--print-certs', "$proj\DJPro.apk")

# Каждый файл программы должен лежать в APK под точным именем
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead("$proj\DJPro.apk")
try { $names = @($zip.Entries | ForEach-Object FullName) } finally { $zip.Dispose() }
$want = @(Get-ChildItem "$out\assets" -Recurse -File | ForEach-Object { $_.FullName.Substring($out.Length + 1).Replace('\', '/') })
$bad = @($want | Where-Object { $names -cnotcontains $_ }) + @($names | Where-Object { $_.Contains('\') })
if ($bad) { Remove-Item "$proj\DJPro.apk"; throw "Неверные имена в APK: $($bad -join ', ')" }
"Файлы программы на месте: $($want.Count)"
Remove-Item "$proj\DJPro.apk.idsig" -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force $out
Get-Item "$proj\DJPro.apk" | Select-Object FullName, Length | Format-List
