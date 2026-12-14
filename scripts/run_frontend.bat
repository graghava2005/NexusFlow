@echo off
echo ===================================================================
echo Starting NexusFlow React Flow & Recharts Frontend (Port 5173)...
echo ===================================================================
cd /d "%~dp0..\frontend"
call npm run dev
pause
