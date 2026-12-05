@echo off
rem Dragon Hero: one-click check for the owner (stamps + tests). Double-click it. Logic: tools\check.py
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONIOENCODING=utf-8
python tools\check.py
pause
