const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config();

// Import models
const User = require("./models/User");

// Connect to MongoDB
const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/online_voting_system";
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("Database connection error:", error);
    process.exit(1);
  }
};

// Sample users
const sampleUsers = [
  {
    name: "Admin User",
    email: "admin@votingsystem.com",
    password: "admin123",
    role: "admin",
    isVerified: true,
    phone: "+1234567890",
    address: "123 Admin Street, City, State",
  },
  {
    name: "John Doe",
    email: "john@example.com",
    password: "password123",
    role: "voter",
    isVerified: true,
    phone: "+1234567891",
    address: "456 Voter Lane, City, State",
    dateOfBirth: "1990-01-15",
  },
  {
    name: "Jane Smith",
    email: "jane@example.com",
    password: "password123",
    role: "voter",
    isVerified: true,
    phone: "+1234567892",
    address: "789 Voter Avenue, City, State",
    dateOfBirth: "1985-05-20",
  },
  {
    name: "Mike Johnson",
    email: "mike@example.com",
    password: "password123",
    role: "voter",
    isVerified: true,
    phone: "+1234567893",
    address: "321 Voter Road, City, State",
    dateOfBirth: "1992-08-10",
  },
];

// Seed function
const seedDatabase = async () => {
  try {
    console.log("Starting database seeding...");

    // Clear existing data
    await User.deleteMany({});
    console.log("Cleared existing users");

    // Create users
    const hashedUsers = await Promise.all(
      sampleUsers.map(async (user) => {
        const hashedPassword = await bcrypt.hash(user.password, 12);
        return { ...user, password: hashedPassword };
      })
    );

    const createdUsers = await User.insertMany(hashedUsers);
    console.log(`Created ${createdUsers.length} users`);

    console.log("Database seeded successfully!");
    console.log("\nSample Login Credentials:");
    console.log("Admin: admin@votingsystem.com / admin123");
    console.log("Voter: john@example.com / password123");
    console.log("Voter: jane@example.com / password123");
    console.log("Voter: mike@example.com / password123");
  } catch (error) {
    console.error("Error seeding database:", error);
  } finally {
    mongoose.connection.close();
  }
};

// Run seeding
connectDB().then(() => {
  seedDatabase();
});
