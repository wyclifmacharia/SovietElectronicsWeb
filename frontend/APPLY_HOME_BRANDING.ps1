# Installs the public branding hooks into the existing App.jsx only.
# Keeps all other components, navigation, Reviews and Philosophy markup intact.
# Run from the frontend project directory after extracting this package.
$ErrorActionPreference = 'Stop'

$appPath = Join-Path $PSScriptRoot 'src\App.jsx'
if (-not (Test-Path -LiteralPath $appPath)) {
  throw 'Cannot locate src\App.jsx. Extract the ZIP into C:\SovietElectronicsWeb\frontend.'
}

$encoding = New-Object System.Text.UTF8Encoding($false)
$original = [System.IO.File]::ReadAllText($appPath, $encoding)
$updated = $original

$import = "import { PublicBrandMark, PublicSocialLinks } from './components/PublicBranding.jsx'"
if (-not $updated.Contains($import)) {
  $importAnchor = "import './App.css'"
  if (-not $updated.Contains($importAnchor)) {
    throw 'App.jsx import block is different from the expected source. No changes applied; follow the manual instructions.'
  }
  $updated = $updated.Replace($importAnchor, "$importAnchor`r`n$import")
}

if (-not $updated.Contains('<PublicBrandMark profile={profile} />')) {
  $brandPattern = '<span\s+className="brand-symbol"[^>]*>\s*S\s*<span>\.</span>\s*</span>\s*<span\s+className="brand-name"[^>]*>.*?</span>\s*</span>'
  $brandRegex = New-Object System.Text.RegularExpressions.Regex($brandPattern, [System.Text.RegularExpressions.RegexOptions]::Singleline)
  if ($brandRegex.Matches($updated).Count -ne 1) {
    throw 'Original header brand markup was not found exactly once. No changes applied; use the manual App.jsx instructions.'
  }
  $updated = $brandRegex.Replace($updated, '<PublicBrandMark profile={profile} />', 1)
}

if (-not $updated.Contains('<PublicSocialLinks profile={profile} />')) {
  $footerAnchor = '<div className="footer-inner">'
  if (([regex]::Matches($updated, [regex]::Escape($footerAnchor))).Count -ne 1) {
    throw 'Footer markup was not found exactly once. No changes applied; use the manual App.jsx instructions.'
  }
  $updated = $updated.Replace($footerAnchor, "$footerAnchor`r`n          <PublicSocialLinks profile={profile} />")
}

if (-not $original.Contains('const [profile, setProfile] = useState(null)') -and -not $original.Contains('const [profile,setProfile] = useState(null)')) {
  # A public settings fetch is required; do not silently duplicate or replace it.
  throw 'Expected public company profile state was not found in App.jsx. No changes applied; review integration instructions.'
}

if ($updated -eq $original) {
  Write-Host 'App.jsx already contains the public branding integration. No changes needed.'
} else {
  $backup = "$appPath.before-public-branding.txt"
  [System.IO.File]::WriteAllText($backup, $original, $encoding)
  [System.IO.File]::WriteAllText($appPath, $updated, $encoding)
  Write-Host 'Public branding integration applied to src\App.jsx.'
  Write-Host "Backup: $backup"
}
Write-Host 'Next: npm run lint; npm run build.'
