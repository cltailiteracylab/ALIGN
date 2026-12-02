@echo off
cd /d "%~dp0activepieces"
docker compose stop
echo ActivePieces and the gate are stopped. Your flows are kept. Firecrawl is still running: use stop-firecrawl.bat for it.
pause
