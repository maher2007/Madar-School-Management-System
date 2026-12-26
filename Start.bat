@echo off
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" goto packages
py -3.12 -m venv .venv 2>nul
if errorlevel 1 py -3 -m venv .venv 2>nul
if errorlevel 1 python -m venv .venv
if not exist ".venv\Scripts\python.exe" goto missing
:packages
.venv\Scripts\python.exe -c "import flask,qrcode,openpyxl,PIL" 2>nul
if not errorlevel 1 goto run
.venv\Scripts\python.exe -m pip install --no-index --find-links=wheels -r requirements.txt
if not errorlevel 1 goto run
.venv\Scripts\python.exe -m pip install --find-links=wheels -r requirements.txt
if errorlevel 1 goto end
:run
.venv\Scripts\python.exe app.py %1
goto end
:missing
echo Please install Python 3.12 x64 with the Python launcher or add Python to PATH.
:end
pause
