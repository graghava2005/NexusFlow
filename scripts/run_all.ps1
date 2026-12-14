# NexusFlow Full-Stack Launcher for Windows PowerShell
Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host " Launching NexusFlow Full-Stack IoT Platform (Node.js + React Flow)" -ForegroundColor Green
Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "Backend API & WebSockets: http://127.0.0.1:8000 (Health: /health)" -ForegroundColor Yellow
Write-Host "Frontend Studio:          http://127.0.0.1:5173" -ForegroundColor Yellow
Write-Host "Database:                 MongoDB Native Time-Series" -ForegroundColor Yellow
Write-Host "Demo Credentials:         demo@nexusflow.io / Demo@12345" -ForegroundColor Yellow
Write-Host "===================================================================" -ForegroundColor Cyan

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $scriptDir "..\backend"
$frontendDir = Join-Path $scriptDir "..\frontend"

# Start Backend Process
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; npm run dev"

Start-Sleep -Seconds 3

# Start Frontend Process
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendDir'; npm run dev"

Start-Sleep -Seconds 3
Start-Process "http://127.0.0.1:5173"
