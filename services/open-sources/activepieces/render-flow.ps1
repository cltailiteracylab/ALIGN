# Generates activepieces\Segment_1_-_Curate_open_resources_gate.json (gitignored)
# from curate-flow.template.json by filling in __GATE_TOKEN__ from activepieces\.env.
#
# Usage (PowerShell):
#   .\activepieces\render-flow.ps1
#   .\activepieces\render-flow.ps1 -AiUrl "http://host.docker.internal:8000/v1/chat/completions" -AiModel "Qwen/Qwen2.5-72B-Instruct" -AiKey "sk-..."
#
# Then in ActivePieces (http://localhost:8080): New Flow -> Import Flow -> select
# activepieces\Segment_1_-_Curate_open_resources_gate.json.
param(
  [string]$GateUrl = "",
  [string]$AiUrl   = "",
  [string]$AiModel = "",
  [string]$AiKey   = ""
)

$ErrorActionPreference = 'Stop'
$apDir    = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile  = Join-Path $apDir '.env'
$template = Join-Path $apDir 'curate-flow.template.json'
$outFile  = Join-Path $apDir 'Segment_1_-_Curate_open_resources_gate.json'

if (-not (Test-Path $envFile)) {
  throw "Missing $envFile. Run run-activepieces.bat once to generate activepieces\.env."
}

$tokenLine = Get-Content $envFile | Where-Object { $_ -like 'GATE_API_TOKEN=*' } | Select-Object -First 1
if (-not $tokenLine) {
  throw "GATE_API_TOKEN not found in $envFile."
}
$token = ($tokenLine -replace '^GATE_API_TOKEN=', '').Trim()

$raw = Get-Content -Path $template -Raw -Encoding UTF8
$raw = $raw.Replace('__GATE_TOKEN__', $token)

if ($GateUrl -or $AiUrl -or $AiModel -or $AiKey) {
  $obj = $raw | ConvertFrom-Json
  $inp = $obj.flows[0].trigger.nextAction.settings.input
  if ($GateUrl) { $inp.gateUrl = $GateUrl }
  if ($AiUrl)   { $inp.aiUrl   = $AiUrl }
  if ($AiModel) { $inp.aiModel = $AiModel }
  if ($AiKey)   { $inp.aiKey   = $AiKey }
  $raw = $obj | ConvertTo-Json -Depth 50
}

[IO.File]::WriteAllText($outFile, $raw, (New-Object Text.UTF8Encoding $false))
Write-Host "Wrote importable flow (gitignored): $outFile"
