@echo off
echo Starting Online Voting System...
echo.

echo Checking if MongoDB is running...
net start | findstr "MongoDB" >nul
if %errorlevel% neq 0 (
    echo MongoDB is not running. Please start MongoDB first.
    echo You can start it by running: net start MongoDB
    pause
    exit /b 1
)

echo Starting backend server...
start "Backend Server" cmd /k "cd backend && npm start"

echo Waiting for backend to start...
timeout /t 5 /nobreak >nul

echo Starting frontend...
start "Frontend Server" cmd /k "cd frontend && npm start"

echo.
echo Both servers are starting...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo Press any key to exit...
pause >nul
