# Prepoznavanje teksta (OCR) ugrađenim Windows OCR-om (Windows.Media.Ocr), bez interneta.
# Hrvatski se koristi ako je dodan u Postavke → Vrijeme i jezik → Jezik i regija; inače jezik korisničkog profila.
#
# Poziva ga server/server.js:  powershell -File ocr.ps1 -Slika C:\...\sken.bmp -Izlaz C:\...\tekst.txt [-Okret 180]
param(
  [Parameter(Mandatory = $true)][string]$Slika,
  [Parameter(Mandatory = $true)][string]$Izlaz,
  [int]$Okret = 0
)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$faza = "pokretanje"
try {
  # Skeneri koji kreću s druge strane stakla daju naopaki sken; OCR treba uspravan tekst.
  $ulaz = $Slika
  if ($Okret -eq 180) {
    $faza = "okretanje"
    Add-Type -AssemblyName System.Drawing
    $img = [System.Drawing.Image]::FromFile($Slika)
    $img.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone)
    $ulaz = [System.IO.Path]::ChangeExtension($Slika, ".ocr.png")
    $img.Save($ulaz, [System.Drawing.Imaging.ImageFormat]::Png)
    $img.Dispose()
  }

  $faza = "učitavanje OCR-a"
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
  $null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
  $null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]
  $null = [Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]
  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
      $_.Name -eq "AsTask" -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq "IAsyncOperation``1" })[0]
  function Cekaj($operacija, [Type]$vrsta) {
    $zadatak = $asTaskGeneric.MakeGenericMethod($vrsta).Invoke($null, @($operacija))
    $null = $zadatak.Wait(-1)
    $zadatak.Result
  }

  $faza = "jezik"
  $hr = New-Object Windows.Globalization.Language "hr"
  if ([Windows.Media.Ocr.OcrEngine]::IsLanguageSupported($hr)) { $motor = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($hr) }
  else { $motor = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages(); [Console]::Error.WriteLine("UPOZORENJE: hrvatski OCR nije instaliran") }
  if ($motor -eq $null) { throw "OCR_NIJE_DOSTUPAN" }

  $faza = "čitanje slike"
  $datoteka = Cekaj ([Windows.Storage.StorageFile]::GetFileFromPathAsync($ulaz)) ([Windows.Storage.StorageFile])
  $tok = Cekaj ($datoteka.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  $dekoder = Cekaj ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($tok)) ([Windows.Graphics.Imaging.BitmapDecoder])
  $bitmapa = Cekaj ($dekoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])

  $faza = "prepoznavanje"
  $rezultat = Cekaj ($motor.RecognizeAsync($bitmapa)) ([Windows.Media.Ocr.OcrResult])
  # Svaki redak: vrh<TAB>visina<TAB>tekst (u točkama), da poslužitelj prepozna razmak između odlomaka.
  $redci = @($rezultat.Lines | ForEach-Object {
    $vrh = 1e9; $dno = 0
    foreach ($r in $_.Words) { $b = $r.BoundingRect; if ($b.Y -lt $vrh) { $vrh = $b.Y }; if ($b.Y + $b.Height -gt $dno) { $dno = $b.Y + $b.Height } }
    if ($vrh -gt $dno) { $vrh = 0; $dno = 0 }
    ([string][int]$vrh) + "`t" + ([string][int]($dno - $vrh)) + "`t" + $_.Text
  })
  $tok.Dispose()
  if ($ulaz -ne $Slika) { Remove-Item $ulaz -ErrorAction SilentlyContinue }

  [System.IO.File]::WriteAllText($Izlaz, ($redci -join "`n"), (New-Object System.Text.UTF8Encoding $false))
  Write-Output ("JEZIK:" + $motor.RecognizerLanguage.LanguageTag)
  Write-Output "OK"
} catch {
  $poruka = $_.Exception.Message
  if ($poruka -match "OCR_NIJE_DOSTUPAN") { $poruka = "Windows OCR nije dostupan. Dodajte hrvatski jezik u Postavke → Vrijeme i jezik → Jezik i regija." }
  [Console]::Error.WriteLine("Faza: " + $faza + " | " + $poruka)
  exit 1
}
