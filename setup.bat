@echo off
echo ========================================
echo Online Voting System Setup
echo ========================================
echo.

echo Installing backend dependencies...
cd backend
call npm install
if %errorlevel% neq 0 (
    echo Error installing backend dependencies!
    pause
    exit /b 1
)

echo.
echo Installing frontend dependencies...
cd ../frontend
call npm install
if %errorlevel% neq 0 (
    echo Error installing frontend dependencies!
    pause
    exit /b 1
)

echo.
echo Installing chart library...
call npm install recharts
if %errorlevel% neq 0 (
    echo Warning: Could not install recharts. Charts may not work properly.
)

echo.
echo ========================================
echo Setup Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Make sure MongoDB is running (local or Atlas)
echo 2. Start backend: cd backend && npm start
echo 3. Start frontend: cd frontend && npm start
echo 4. Open http://localhost:3000
echo.
echo Demo credentials:
echo Admin: admin@votingsystem.com / admin123
echo Voter: john@example.com / password123
echo.
pause
