param(
  [string]$Url = "https://turno-cero-filo-del-abismo.vercel.app"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$qrPng = Join-Path $root "Entregables\Codigo-QR.png"
$qrScript = Join-Path $root "Entregables\plantillas\generar_qr.mjs"
$manUserHtml = Join-Path $root "Entregables\plantillas\manual_usuario.html"
$manTechHtml = Join-Path $root "Entregables\plantillas\manual_tecnico.html"
$manUserPdf = Join-Path $root "Entregables\Manual-de-Usuario.pdf"
$manTechPdf = Join-Path $root "Entregables\Manual-Tecnico.pdf"
$descDir = Join-Path $root "public\descargas"

Write-Host "1) Generando Codigo-QR.png para: $Url"
node $qrScript $Url $qrPng

$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) {
  $edge = "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
}
if (-not (Test-Path $edge)) {
  throw "No se encontro Microsoft Edge para exportar los PDFs."
}

$tmpProfile = Join-Path $env:TEMP "TurnoCero_edge_pdf"
if (Test-Path $tmpProfile) { Remove-Item $tmpProfile -Recurse -Force }
New-Item -ItemType Directory -Path $tmpProfile -Force | Out-Null

function Render-Pdf($htmlPath, $pdfPath) {
  $uri = ([System.Uri]$htmlPath).AbsoluteUri
  if (Test-Path $pdfPath) { Remove-Item $pdfPath -Force }
  $argList = @(
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer",
    "--allow-file-access-from-files",
    "--user-data-dir=""$tmpProfile""",
    "--print-to-pdf=""$pdfPath""",
    """$uri"""
  )
  Start-Process -FilePath $edge -ArgumentList $argList -Wait -NoNewWindow | Out-Null
  if (-not (Test-Path $pdfPath)) { throw "Fallo al generar $pdfPath" }
  Write-Host ("PDF_OK: " + $pdfPath + " (" + [math]::Round((Get-Item $pdfPath).Length / 1KB, 1) + " KB)")
}

Write-Host "2) Renderizando Manual-de-Usuario.pdf..."
Render-Pdf $manUserHtml $manUserPdf

Write-Host "3) Renderizando Manual-Tecnico.pdf..."
Render-Pdf $manTechHtml $manTechPdf

Remove-Item $tmpProfile -Recurse -Force -ErrorAction SilentlyContinue

if (-not (Test-Path $descDir)) { New-Item -ItemType Directory -Path $descDir -Force | Out-Null }
Copy-Item $manUserPdf $descDir -Force
Copy-Item $manTechPdf $descDir -Force
Copy-Item $qrPng $descDir -Force

Write-Host "Listo. Entregables y public/descargas actualizados con la URL: $Url"
