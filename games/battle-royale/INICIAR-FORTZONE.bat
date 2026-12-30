@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (set "PYTHON=python") else (set "PYTHON=py")
%PYTHON% --version || (echo Instale o Python 3 para iniciar o servidor local. & pause & exit /b 1)
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:8765/"
%PYTHON% -m http.server 8765 --bind 127.0.0.1
pause
