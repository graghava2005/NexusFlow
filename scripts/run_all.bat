@echo off
echo ===================================================================
echo Launching NexusFlow Full-Stack IoT Platform (Backend + Frontend)
echo ===================================================================
echo Backend API & WebSockets: http://127.0.0.1:8000 (Docs: /docs)
echo Frontend Dashboard:       http://127.0.0.1:5173
echo Demo Credentials:         demo@nexusflow.io / Demo@12345
echo ===================================================================

start "NexusFlow Backend" cmd /k "%~dp0run_backend.bat"
timeout /t 3 /nobreak >nul
start "NexusFlow Frontend" cmd /k "%~dp0run_frontend.bat"

echo.
echo Both servers initiated in separate terminals.
echo Opening browser to http://127.0.0.1:5173 ...
timeout /t 4 /nobreak >nul
start http://127.0.0.1:5173
