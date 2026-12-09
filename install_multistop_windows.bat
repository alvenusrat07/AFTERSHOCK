@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if %errorlevel%==0 (
  py -3 -m pip install -r requirements_multistop.txt
) else (
  python -m pip install -r requirements_multistop.txt
)
if errorlevel 1 (
  echo Installation failed. Check Python and internet access.
) else (
  echo NumPy dependency ready. Run run_windows.bat next.
)
pause
