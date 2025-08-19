@echo off
echo 🔥 Setting up Windows Firewall for Poker Irys v2.0...
echo.

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo ⚠️  Error: This script requires administrator privileges
    echo    Please run as Administrator
    echo.
    pause
    exit /b 1
)

REM Add firewall rules for port 3000
echo Adding firewall rules for port 3000...
netsh advfirewall firewall add rule name="Poker Irys Server (Inbound)" dir=in action=allow protocol=TCP localport=3000
netsh advfirewall firewall add rule name="Poker Irys Server (Outbound)" dir=out action=allow protocol=TCP localport=3000

echo.
echo ✅ Firewall rules added successfully!
echo.
echo 🎮 You can now start the server with: node server.js
echo 📱 Other devices on your network can connect to:
echo    http://[YOUR_IP]:3000
echo.
pause
