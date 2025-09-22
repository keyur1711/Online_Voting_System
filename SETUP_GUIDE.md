# Online Voting System - Setup Guide

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas)

### 1. Start the Backend Server

```bash
# Navigate to backend directory
cd backend

# Install dependencies (if not already installed)
npm install

# Start the backend server
npm start
```

The backend server will run on `http://localhost:5000`

### 2. Start the Frontend Development Server

```bash
# Navigate to frontend directory (in a new terminal)
cd frontend

# Install dependencies (if not already installed)
npm install

# Start the frontend development server
npm start
```

The frontend will run on `http://localhost:3000`

### 3. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## 🔑 Demo Credentials

### Admin Account
- **Email**: admin@votingsystem.com
- **Password**: admin123

### Voter Account
- **Email**: john@example.com
- **Password**: password123

## 🛠️ Troubleshooting

### Issue: Home and Elections pages show empty content

**Solution**: Make sure the backend server is running on port 5000. The frontend is configured to proxy API calls to the backend server.

1. Check if backend is running:
   ```bash
   cd backend
   npm start
   ```

2. Verify the backend is accessible:
   - Open http://localhost:5000/api/elections in your browser
   - You should see JSON data with elections

3. Check browser console for any API errors

### Issue: Database Connection Error

**Solution**: Make sure MongoDB is running or update the connection string.

1. **Local MongoDB**:
   ```bash
   # Start MongoDB service
   sudo systemctl start mongod
   ```

2. **MongoDB Atlas**:
   - Update `MONGODB_URI` in `backend/.env` file
   - Get connection string from MongoDB Atlas dashboard

### Issue: CORS Errors

**Solution**: The backend is configured with CORS enabled. If you still see CORS errors, check the backend server logs.

## 📁 Project Structure

```
Online_Voting_System/
├── backend/                 # Node.js/Express API
│   ├── models/             # MongoDB models
│   ├── routes/             # API routes
│   ├── middleware/         # Authentication middleware
│   └── server.js           # Main server file
├── frontend/               # React frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── pages/          # Page components
│   │   ├── contexts/       # React contexts
│   │   └── App.js          # Main app component
│   └── package.json        # Frontend dependencies
└── README.md               # Project documentation
```

## 🎨 Recent Design Improvements

The application has been enhanced with:
- Modern UI/UX design with Tailwind CSS
- Smooth animations and transitions
- Responsive design for all devices
- Enhanced color scheme and typography
- Interactive hover effects and micro-animations
- Better error handling and loading states

## 🔧 Development

### Backend Development
```bash
cd backend
npm run dev  # Uses nodemon for auto-restart
```

### Frontend Development
```bash
cd frontend
npm start    # Hot reload enabled
```

## 📝 API Endpoints

- `GET /api/elections` - Get all elections
- `GET /api/elections/active` - Get active elections
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/users` - Get users (admin only)

For complete API documentation, check the backend routes files.
