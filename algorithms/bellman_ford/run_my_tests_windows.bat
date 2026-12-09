@echo off
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel%==0 (
    py -3 "bellman_ford.py"
) else (
    python "bellman_ford.py"
)
if errorlevel 1 echo TEST FAILED
pause
