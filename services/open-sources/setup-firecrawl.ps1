# Starts a self-hosted Firecrawl with Docker and checks that it works.
# Run it by double-clicking run-setup.bat. Progress goes to setup-log.txt.
$ErrorActionPreference = 'Continue'
$root  = Split-Path -Parent $MyInvocation.MyCommand.Path
$src   = Join-Path $root 'firecrawl-src'
$log   = Join-Path $root 'setup-log.txt'
$build = Join-Path $root 'docker-build-log.txt'

function Log([string]$m) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')  $m"
  Write-Host $line
  Add-Content -Path $log -Value $line -Encoding UTF8
}
function Finish([string]$status) {
  Log "RESULT: $status"
  Write-Host ""
  Read-Host "Press Enter to close this window"
  exit
}

Log "=== Firecrawl setup started ==="

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Finish "FAILED - Docker is not installed. Install Docker Desktop from https://www.docker.com/products/docker-desktop/ , open it once, then run this again."
}
Log ("docker: " + (docker --version))

cmd /c "docker info >nul 2>&1"
if ($LASTEXITCODE -ne 0) {
  Finish "FAILED - Docker is installed but not running. Open Docker Desktop, wait until it shows it is running, then run this again."
}
Log ("docker engine: " + (docker info --format "{{.NCPU}} CPUs, {{.MemTotal}} bytes of memory"))

if (-not (Test-Path (Join-Path $src 'docker-compose.yaml'))) {
  Finish "FAILED - the firecrawl-src folder is missing or incomplete."
}

$envFile = Join-Path $src '.env'
if (-not (Test-Path $envFile)) {
  $pw = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
  $lines = @(
    'USE_DB_AUTHENTICATION=false',
    'POSTGRES_USER=postgres',
    "POSTGRES_PASSWORD=$pw",
    'POSTGRES_DB=postgres',
    'PORT=127.0.0.1:3002'
  )
  [System.IO.File]::WriteAllLines($envFile, $lines)
  Log "wrote .env (random database password; API reachable from this computer only)"
} else {
  Log ".env already exists, keeping it"
}

Log "building and starting containers. The first run can take 15 to 40 minutes."
Log "details are written to docker-build-log.txt"
Push-Location $src
cmd /c "docker compose up --build -d > `"$build`" 2>&1"
$code = $LASTEXITCODE
# RabbitMQ often needs longer than its 20-second health check on first start.
# Its container keeps booting after compose gives up, so wait and try again.
for ($try = 1; $code -ne 0 -and $try -le 4; $try++) {
  Log "start attempt failed (code $code). Waiting 30 seconds and retrying ($try of 4)..."
  Start-Sleep -Seconds 30
  cmd /c "docker compose up -d >> `"$build`" 2>&1"
  $code = $LASTEXITCODE
}
if ($code -ne 0) {
  cmd /c "docker compose ps --all >> `"$build`" 2>&1"
  cmd /c "docker compose logs --tail=60 rabbitmq >> `"$build`" 2>&1"
  Pop-Location
  Log "docker compose exited with code $code. Last lines:"
  Get-Content $build -Tail 25 | ForEach-Object { Log "  | $_" }
  Finish "FAILED - docker compose up failed. See docker-build-log.txt."
}
Log "containers started:"
docker compose ps --all --format "table {{.Service}}\t{{.State}}\t{{.Status}}" | ForEach-Object { Log "  | $_" }
Pop-Location

Log "waiting for the API to answer on http://127.0.0.1:3002 ..."
$ready = $false
for ($i = 0; $i -lt 36; $i++) {
  try {
    $h = Invoke-RestMethod -Uri 'http://127.0.0.1:3002/v0/health/readiness' -TimeoutSec 5
    if ($h.status -eq 'ok') { $ready = $true; break }
  } catch { }
  Start-Sleep -Seconds 10
}
if (-not $ready) {
  Push-Location $src
  cmd /c "docker compose logs --tail=60 api >> `"$build`" 2>&1"
  docker compose ps --all --format "table {{.Service}}\t{{.State}}\t{{.Status}}" | ForEach-Object { Log "  | $_" }
  Pop-Location
  Finish "FAILED - the API did not become ready within 6 minutes. API logs were added to docker-build-log.txt."
}
Log "API is answering"

$body = '{"url":"https://example.com","formats":["markdown"],"timeout":60000}'
$ok = $false
for ($i = 1; $i -le 3; $i++) {
  try {
    $r = Invoke-RestMethod -Method Post -Uri 'http://127.0.0.1:3002/v2/scrape' -ContentType 'application/json' -Body $body -TimeoutSec 90
    $r | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $root 'scrape-test.json') -Encoding UTF8
    if ($r.success -and $r.data.markdown) {
      $md = [string]$r.data.markdown
      Log ("test scrape of example.com worked. Markdown starts: " + $md.Substring(0, [Math]::Min(70, $md.Length)).Replace("`n", ' '))
      $ok = $true
      break
    }
    Log "test scrape attempt $i returned success=false"
  } catch {
    Log ("test scrape attempt $i failed: " + $_.Exception.Message)
  }
  Start-Sleep -Seconds 20
}
if ($ok) { Finish "OK - Firecrawl is running at http://127.0.0.1:3002" }
Push-Location $src
cmd /c "docker compose logs --tail=80 api playwright-service >> `"$build`" 2>&1"
Pop-Location
Finish "FAILED - the API is up but the test scrape did not work. Logs were added to docker-build-log.txt."
