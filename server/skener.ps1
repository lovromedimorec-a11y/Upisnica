# Skeniranje preko Windows WIA (Windows Image Acquisition).
# Radi sa skenerima koji imaju WIA upravljački program, npr. Canon CanoScan LiDE 400.
# Skenira se cijelo staklo; okvir Skener u Upisnici prikazuje dio 20,8 × 29,7 cm (7:10) od kuta u kojem leži knjiga.
#
# Poziva ga server/server.js:  powershell -File skener.ps1 -Dpi 75 -Izlaz C:\...\sken   (nastavak dodaje skripta)
param(
  [int]$Dpi = 75,
  [string]$Izlaz = "",
  [switch]$Popis,        # samo ispiše spojene skenere (UREDJAJ:id|naziv)
  [string]$Uredjaj = "", # DeviceID odabranog skenera; prazno = prvi pronađeni
  [switch]$Sivo,         # sivi tonovi (OCR): brže i manja datoteka
  [int]$Okret = 0,  # 180: sken se u pregledniku okreće, a skenira se suprotni kut stakla
  [double]$Sirina = 0,  # cm; 0 = cijelo staklo. Skener kreće od kuta u kojem leži knjiga,
  [double]$Visina = 0   # pa manja površina znači kraći prolaz (OCR i skenovi 2–5 kad je format poznat).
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
  if ($Popis) {
    foreach ($d in $dm.DeviceInfos) { if ($d.Type -eq 1) { $ime = ""; try { $ime = [string]$d.Properties.Item("Name").Value } catch { }; Write-Output ("UREDJAJ:" + $d.DeviceID + "|" + $ime) } }
    Write-Output "OK"; exit 0
  }
  $info = $null
  foreach ($d in $dm.DeviceInfos) { if ($d.Type -eq 1 -and ($Uredjaj -eq "" -or $d.DeviceID -eq $Uredjaj)) { $info = $d; break } }   # 1 = skener
  if ($info -eq $null -and $Uredjaj -ne "") { foreach ($d in $dm.DeviceInfos) { if ($d.Type -eq 1) { $info = $d; break } } }   # odabrani nije spojen: prvi pronađeni
  if ($info -eq $null) { Write-Error "SKENER_NIJE_SPOJEN" }

  $faza = "spajanje"
  $veza = $info.Connect()   # (PowerShell ne razlikuje velika i mala slova: $uredjaj bi bio isti kao parametar $Uredjaj)
  $stavka = $veza.Items.Item(1)

  $faza = "postavke"
  if ($Sivo) { Postavi $stavka 6146 2 } else { Postavi $stavka 6146 1 }   # 1 = boja, 2 = sivi tonovi
  Postavi $stavka 6147 $Dpi                  # vodoravna razlučivost
  Postavi $stavka 6148 $Dpi                  # okomita razlučivost
  # Skenira se cijelo staklo. Aplikacija iz skena sama uzima dio 20,8 × 29,7 cm od kuta u kojem
  # leži knjiga (uz okret), računajući po DPI-ju, pa rub stakla ne može odrezati knjigu.
  $maxX = $null; $maxY = $null
  foreach ($p in $stavka.Properties) {
    try { if ($p.PropertyID -eq 6151) { $maxX = [int]$p.SubTypeMax } elseif ($p.PropertyID -eq 6152) { $maxY = [int]$p.SubTypeMax } } catch { }
  }
  if ($maxX -eq $null) { $maxX = [int][math]::Round(21.6 / 2.54 * $Dpi) }
  if ($maxY -eq $null) { $maxY = [int][math]::Round(29.7 / 2.54 * $Dpi) }
  if ($Sirina -gt 0) { $maxX = [math]::Min($maxX, [int][math]::Round($Sirina / 2.54 * $Dpi)) }
  if ($Visina -gt 0) { $maxY = [math]::Min($maxY, [int][math]::Round($Visina / 2.54 * $Dpi)) }
  Postavi $stavka 6149 0                     # početak X
  Postavi $stavka 6150 0                     # početak Y
  Postavi $stavka 6151 $maxX                 # širina u točkama (cijelo staklo)
  Postavi $stavka 6152 $maxY                 # visina u točkama (cijelo staklo)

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
  Write-Output ("VELICINA:" + $slika.Width + "x" + $slika.Height)
  Write-Output ("PODRUCJE:" + $maxX + "x" + $maxY + " tocaka pri " + $Dpi + " DPI")
  Write-Output "OK"
} catch {
  $poruka = $_.Exception.Message
  if ($poruka -match "SKENER_NIJE_SPOJEN") { $poruka = "Skener nije pronađen. Provjerite je li spojen i uključen." }
  elseif ($poruka -match "0x80210006") { $poruka = "Skener je zauzet. Zatvorite druge programe za skeniranje i pokušajte ponovo." }
  elseif ($poruka -match "0x80210015") { $poruka = "Skener nije pronađen. Provjerite je li spojen i uključen." }
  [Console]::Error.WriteLine("Faza: " + $faza + " | " + $poruka)
  exit 1
}
