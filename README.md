# Online Voting System

A comprehensive online voting system built with MERN stack (MongoDB, Express.js, React.js, Node.js).

## Features

- **Secure Authentication**: JWT-based authentication with role-based access control
- **Election Management**: Create, manage, and monitor elections
- **Candidate Management**: Add and manage election candidates
- **Voting System**: Secure voting with vote tracking
- **Results Dashboard**: Real-time results and analytics
- **User Management**: Admin panel for user management
- **Responsive Design**: Modern UI with Tailwind CSS

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local installation or MongoDB Atlas)
- npm or yarn

## Quick Start

### Option 1: Using the Setup Script (Windows)

1. Make sure MongoDB is running on your system
2. Double-click `start-app.bat` to start both servers automatically

### Option 2: Manual Setup

1. **Install Dependencies**
   ```bash
   # Install backend dependencies
   cd backend
   npm install
   
   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

2. **Start MongoDB**
   ```bash
   # Windows
   net start MongoDB
   
   # macOS/Linux
   sudo systemctl start mongod
   ```

3. **Start Backend Server**
   ```bash
   cd backend
   npm start
   ```

4. **Start Frontend Server** (in a new terminal)
   ```bash
   cd frontend
   npm start
   ```

## Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## Default Login Credentials

### Admin Account
- **Email**: admin@votingsystem.com
- **Password**: admin123

### Voter Account
- **Email**: john@example.com
- **Password**: password123

## Project Structure

```
Online_Voting_System/
├── backend/                 # Backend API server
│   ├── models/             # MongoDB models
│   ├── routes/            # API routes
│   ├── middleware/        # Authentication middleware
│   └── server.js          # Main server file
├── frontend/              # React frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   ├── pages/         # Page components
│   │   ├── contexts/      # React contexts
│   │   └── App.js         # Main app component
│   └── public/           # Static files
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile

### Elections
- `GET /api/elections` - Get all elections
- `POST /api/elections` - Create election (Admin only)
- `GET /api/elections/:id` - Get election details
- `PUT /api/elections/:id` - Update election (Admin only)
- `DELETE /api/elections/:id` - Delete election (Admin only)

### Candidates
- `GET /api/candidates` - Get all candidates
- `POST /api/candidates` - Create candidate (Admin only)
- `PUT /api/candidates/:id` - Update candidate (Admin only)
- `DELETE /api/candidates/:id` - Delete candidate (Admin only)

### Votes
- `POST /api/votes` - Cast vote
- `GET /api/votes/election/:id` - Get election votes (Admin only)

## Technologies Used

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - MongoDB ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing

### Frontend
- **React.js** - Frontend framework
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **React Query** - Data fetching
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **React Hook Form** - Form handling

## Environment Variables

Create a `.env` file in the backend directory:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/online_voting_system
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRE=7d
```

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error**
   - Ensure MongoDB is running
   - Check connection string in `.env` file
   - Verify MongoDB service is started

2. **Port Already in Use**
   - Change PORT in `.env` file
   - Kill existing processes using the port

3. **Frontend Not Loading Data**
   - Ensure backend server is running on port 5000
   - Check browser console for errors
   - Verify API endpoints are accessible

4. **Authentication Issues**
   - Clear browser localStorage
   - Check JWT token expiration
   - Verify user credentials

### Getting Help

If you encounter any issues:
1. Check the console logs for error messages
2. Ensure all dependencies are installed
3. Verify MongoDB is running
4. Check network connectivity

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.