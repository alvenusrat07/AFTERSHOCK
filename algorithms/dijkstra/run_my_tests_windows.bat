@echo off
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel%==0 (
    py -3 "dijkstra.py"
) else (
    python "dijkstra.py"
)
if errorlevel 1 echo TEST FAILED
pause
