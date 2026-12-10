# Skeniranje preko Windows WIA (Windows Image Acquisition).
# Radi sa skenerima koji imaju WIA upravljački program, npr. Canon CanoScan LiDE 400.
# Skenira se samo gornji lijevi dio stakla, 20,8 × 29,7 cm (omjer okvira Skener u Upisnici, 7:10),
# jer knjiga uvijek leži u gornjem lijevom kutu.
#
# Poziva ga server/server.js:  powershell -File skener.ps1 -Dpi 75 -Izlaz C:\...\sken   (nastavak dodaje skripta)
param(
  [Parameter(Mandatory = $true)][int]$Dpi,
  [Parameter(Mandatory = $true)][string]$Izlaz,
  [int]$Okret = 0   # okret se primjenjuje u pregledniku; ovdje samo za zapis
)
$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$JPEG = "{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}"

function Postavi($objekt, [int]$id, $vrijednost) {
  foreach ($p in $objekt.Properties) {
    if ($p.PropertyID -eq $id) {
      try { if ($p.SubType -eq 1 -and $vrijednost -gt $p.SubTypeMax) { $vrijednost = $p.SubTypeMax } } catch { }
      $p.Value = $vrijednost
      return
    }
  }
}

$faza = "pokretanje"
try {
  $dm = New-Object -ComObject WIA.DeviceManager
  $info = $null
  foreach ($d in $dm.DeviceInfos) { if ($d.Type -eq 1) { $info = $d; break } }   # 1 = skener
  if ($info -eq $null) { Write-Error "SKENER_NIJE_SPOJEN" }

  $faza = "spajanje"
  $uredjaj = $info.Connect()
  $stavka = $uredjaj.Items.Item(1)

  $faza = "postavke"
  Postavi $stavka 6146 1                     # boja
  Postavi $stavka 6147 $Dpi                  # vodoravna razlučivost
  Postavi $stavka 6148 $Dpi                  # okomita razlučivost
  $sirina = [int][math]::Round(20.8 / 2.54 * $Dpi)
  $visina = [int][math]::Round(29.7 / 2.54 * $Dpi)
  $pocX = 0; $pocY = 0
  Postavi $stavka 6149 $pocX                 # početak X
  Postavi $stavka 6150 $pocY                 # početak Y
  Postavi $stavka 6151 $sirina               # širina u točkama
  Postavi $stavka 6152 $visina               # visina u točkama

  $faza = "skeniranje"
  try { $slika = $stavka.Transfer($JPEG) } catch { $faza = "skeniranje (zadani format)"; $slika = $stavka.Transfer() }

  # Spremi u formatu u kojem je skener predao sliku (preglednik prikazuje JPEG, PNG i BMP).
  $faza = "spremanje"
  $format = [string]$slika.FormatID
  $nastavak = ".bmp"
  if ($format -eq "{B96B3CAE-0728-11D3-9D7B-0000F81EF32E}") { $nastavak = ".jpg" }
  elseif ($format -eq "{B96B3CAF-0728-11D3-9D7B-0000F81EF32E}") { $nastavak = ".png" }
  $datoteka = $Izlaz + $nastavak
  if (Test-Path $datoteka) { Remove-Item $datoteka }
  $slika.SaveFile($datoteka)
  Write-Output ("DATOTEKA:" + $datoteka)
  Write-Output "OK"
} catch {
  $poruka = $_.Exception.Message
  if ($poruka -match "SKENER_NIJE_SPOJEN") { $poruka = "Skener nije pronađen. Provjerite je li spojen i uključen." }
  elseif ($poruka -match "0x80210006") { $poruka = "Skener je zauzet. Zatvorite druge programe za skeniranje i pokušajte ponovo." }
  elseif ($poruka -match "0x80210015") { $poruka = "Skener nije pronađen. Provjerite je li spojen i uključen." }
  [Console]::Error.WriteLine("Faza: " + $faza + " | " + $poruka)
  exit 1
}
