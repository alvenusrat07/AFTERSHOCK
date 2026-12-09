@echo off
setlocal
cd /d "%~dp0"
set "AFTERSHOCK_PORT=8780"
title AFTERSHOCK - FINAL LIVE REPLANNING R2
color 0A
echo.
echo ================================================
echo   AFTERSHOCK - FINAL LIVE REPLANNING R2
echo   Single-Stop / Multi-Stop / Live Replanning
echo ================================================
echo   Project: %CD%
echo   Main: http://127.0.0.1:8780/
echo   Live: http://127.0.0.1:8780/dynamic.html
echo   Keep this window open. Press CTRL+C to stop.
echo.
py -3 -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 goto run_py
python -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 goto run_python
echo Python 3.10 or newer is required. Install Python and enable PATH.
pause
exit /b 1
:run_py
py -3 "optimization\launch_final.py"
goto done
:run_python
python "optimization\launch_final.py"
:done
if not errorlevel 1 exit /b 0
echo Server failed to start. Check the error above.
pause
exit /b 1
