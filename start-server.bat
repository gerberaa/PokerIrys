@echo off
title Poker Irys v2.0 - Local Network Server
color 0A

echo.
echo ░█▀█░█▀█░█░█░█▀▀░█▀▄░░░▀█▀░█▀▄░█░█░█▀▀
echo ░█▀▀░█░█░█▀▄░█▀▀░█▀▄░░░░█░░█▀▄░░█░░▀▀█
echo ░▀░░░▀▀▀░▀░▀░▀▀▀░▀░▀░░░▀▀▀░▀░▀░░▀░░▀▀▀
echo.
echo ════════════════════════════════════════
echo           Local Network Setup v2.0
echo ════════════════════════════════════════
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Node.js not found! Please install Node.js first.
    echo    Download from: https://nodejs.org
    pause
    exit /b 1
)

REM Check if server.js exists
if not exist "server.js" (
    echo ❌ server.js not found in current directory!
    echo    Please run this from the project folder.
    pause
    exit /b 1
)

echo 🔍 Checking network configuration...
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr "IPv4"') do set "LOCAL_IP=%%a"
set LOCAL_IP=%LOCAL_IP:~1%

echo 🌐 Local IP Address: %LOCAL_IP%
echo 🎯 Server will be available at: http://%LOCAL_IP%:3000
echo.

REM Check firewall status
echo 🔥 Checking Windows Firewall...
netsh advfirewall firewall show rule name="Poker Irys Server (Inbound)" >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ⚠️  Firewall rule not found. 
    echo    Run setup-firewall.bat as Administrator to fix this.
    echo.
)

echo 🚀 Starting Poker Irys Enhanced Server...
echo.
echo ════════════════════════════════════════
echo  Players can connect from other devices:
echo  http://%LOCAL_IP%:3000
echo ════════════════════════════════════════
echo.
echo Press Ctrl+C to stop the server
echo.

REM Start the server
node server.js

pause
