@echo off
title Gate live test
cd /d "%~dp0gate"
set PYTHONIOENCODING=utf-8
set PY=python
if exist "%USERPROFILE%\anaconda3\python.exe" set PY="%USERPROFILE%\anaconda3\python.exe"
echo Running the live test, this takes a minute or two...
%PY% live_test.py > "%~dp0live-test-log.txt" 2>&1
type "%~dp0live-test-log.txt"
echo.
pause
