@echo off
title Stop Firecrawl
cd /d "%~dp0firecrawl-src"
docker compose down
echo.
echo Firecrawl stopped. Run run-setup.bat to start it again.
pause
