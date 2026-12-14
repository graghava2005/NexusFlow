@echo off
echo ===================================================================
echo Starting NexusFlow Reactive Node.js / Express Backend (Port 8000)...
echo Native MongoDB Time-Series & RxJS Visual Stream Compiler
echo ===================================================================
cd /d "%~dp0..\backend"
call npm run dev
pause
