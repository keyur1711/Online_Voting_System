const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/elections", require("./routes/elections"));
app.use("/api/candidates", require("./routes/candidates"));
app.use("/api/votes", require("./routes/votes"));
app.use("/api/users", require("./routes/users"));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong!" });
});

// 404 handler
app.use("*", (req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Database connection
const connectDB = async () => {
  try {
    const mongoUri =
      process.env.MONGODB_URI ||
      "mongodb://localhost:27017/online_voting_system";
    const conn = await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // Ensure correct indexes for candidates collection
    try {
      const candidates = mongoose.connection.collection("candidates");
      const indexes = await candidates.indexes();
      const hasWrongUnique = indexes.some(
        (idx) => idx.name === "email_1" && idx.unique === true
      );
      if (hasWrongUnique) {
        console.log("Fixing candidates indexes: dropping email_1 unique index...");
        await candidates.dropIndex("email_1");
      }
      // Create compound unique index to allow same email across different elections
      await candidates.createIndex(
        { email: 1, election: 1 },
        { unique: true, name: "email_1_election_1" }
      );
    } catch (idxErr) {
      console.warn("Index check/create failed (non-fatal):", idxErr.message);
    }

    // Run seed data if database is empty
    const userCount = await mongoose.connection.db
      .collection("users")
      .countDocuments();
    if (userCount === 0) {
      console.log("Database is empty, running seed data...");
      const { seedDatabase } = require("./seedData");
      await seedDatabase();
    }
  } catch (error) {
    console.error("Database connection error:", error);
    console.log(
      "Please make sure MongoDB is running or update MONGODB_URI in .env file"
    );
    console.log("You can install MongoDB locally or use MongoDB Atlas (cloud)");
    process.exit(1);
  }
};

// Start server
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});

module.exports = app;
