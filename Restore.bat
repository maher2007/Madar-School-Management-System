@echo off
cd /d "%~dp0"
.venv\Scripts\python.exe restore.py
if errorlevel 1 pause
