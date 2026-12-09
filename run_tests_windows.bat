@echo off
setlocal
cd /d "%~dp0"
echo.
echo === AFTERSHOCK MODULE + FROZEN INTEGRATION TESTS ===
where py >nul 2>&1
if %errorlevel%==0 (
    py -3 -m unittest discover -s tests -v
    if errorlevel 1 goto failed
    py -3 tools\check_frozen.py
    if errorlevel 1 goto failed
) else (
    python -m unittest discover -s tests -v
    if errorlevel 1 goto failed
    python tools\check_frozen.py
    if errorlevel 1 goto failed
)
echo.
echo ALL CHECKS PASSED - READY TO SHARE
pause
exit /b 0
:failed
echo Some tests failed. Do not integrate these changes.
pause
exit /b 1
