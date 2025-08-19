@echo off
title Poker Irys v2.0 - Local Network Server
echo.
echo ===============================================
echo   🎰 Poker Irys v2.0 - Local Network Mode  
echo ===============================================
echo.
echo Starting server for local network access...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo ❌ Error: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if package.json exists
if not exist package.json (
    echo ❌ Error: package.json not found
    echo Make sure you're in the correct directory
    pause
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist node_modules (
    echo 📦 Installing dependencies...
    npm install
    if %ERRORLEVEL% neq 0 (
        echo ❌ Error: Failed to install dependencies
        pause
        exit /b 1
    )
    echo.
)

echo 🚀 Starting Poker Irys server...
echo.
echo ℹ️  Instructions for local network play:
echo    1. Make sure all devices are on the same WiFi network
echo    2. Share the IP address shown below with other players
echo    3. Other devices can connect using that IP address
echo    4. Press Ctrl+C to stop the server
echo.

REM Start the server
node server.js

pause
