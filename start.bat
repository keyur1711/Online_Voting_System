@echo off
echo ========================================
echo Starting Online Voting System
echo ========================================
echo.

echo Starting backend server...
start "Backend Server" cmd /k "cd backend && npm start"

echo Waiting 5 seconds for backend to start...
timeout /t 5 /nobreak > nul

echo Starting frontend server...
start "Frontend Server" cmd /k "cd frontend && npm start"

echo.
echo ========================================
echo Both servers are starting!
echo ========================================
echo.
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo Demo credentials:
echo Admin: admin@votingsystem.com / admin123
echo Voter: john@example.com / password123
echo.
echo Press any key to close this window...
pause > nul
