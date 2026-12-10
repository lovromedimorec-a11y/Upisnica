# Skeniranje preko Windows WIA (Windows Image Acquisition).
# Radi sa skenerima koji imaju WIA upravljački program, npr. Canon CanoScan LiDE 400.
# Skenira se samo gornji lijevi dio stakla, 20,8 × 29,7 cm (omjer okvira Skener u Upisnici, 7:10),
# jer knjiga uvijek leži u gornjem lijevom kutu.
#
# Poziva ga server/server.js:  powershell -File skener.ps1 -Dpi 75 -Izlaz C:\...\sken.jpg
param(
  [Parameter(Mandatory = $true)][int]$Dpi,
  [Parameter(Mandatory = $true)][string]$Izlaz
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

try {
  $dm = New-Object -ComObject WIA.DeviceManager
  $info = $null
  foreach ($d in $dm.DeviceInfos) { if ($d.Type -eq 1) { $info = $d; break } }   # 1 = skener
  if ($info -eq $null) { Write-Error "SKENER_NIJE_SPOJEN" }

  $uredjaj = $info.Connect()
  $stavka = $uredjaj.Items.Item(1)

  Postavi $stavka 6146 1                     # boja
  Postavi $stavka 6147 $Dpi                  # vodoravna razlučivost
  Postavi $stavka 6148 $Dpi                  # okomita razlučivost
  Postavi $stavka 6149 0                     # početak X
  Postavi $stavka 6150 0                     # početak Y
  Postavi $stavka 6151 ([int][math]::Round(20.8 / 2.54 * $Dpi))   # širina u točkama
  Postavi $stavka 6152 ([int][math]::Round(29.7 / 2.54 * $Dpi))   # visina u točkama

  $slika = $stavka.Transfer($JPEG)
  if ($slika.FormatID -ne $JPEG) {
    $obrada = New-Object -ComObject WIA.ImageProcess
    $obrada.Filters.Add($obrada.FilterInfos.Item("Convert").FilterID)
    $obrada.Filters.Item(1).Properties.Item("FormatID").Value = $JPEG
    $obrada.Filters.Item(1).Properties.Item("Quality").Value = 90
    $slika = $obrada.Apply($slika)
  }
  if (Test-Path $Izlaz) { Remove-Item $Izlaz }
  $slika.SaveFile($Izlaz)
  Write-Output "OK"
} catch {
  $poruka = $_.Exception.Message
  if ($poruka -match "SKENER_NIJE_SPOJEN") { $poruka = "Skener nije pronađen. Provjerite je li spojen i uključen." }
  elseif ($poruka -match "0x80210006") { $poruka = "Skener je zauzet. Zatvorite druge programe za skeniranje i pokušajte ponovo." }
  elseif ($poruka -match "0x80210015") { $poruka = "Skener nije pronađen. Provjerite je li spojen i uključen." }
  [Console]::Error.WriteLine($poruka)
  exit 1
}
