const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config();

// Import models
const User = require("./models/User");
const Election = require("./models/Election");
const Candidate = require("./models/Candidate");
const Vote = require("./models/Vote");

// Sample data
const sampleUsers = [
  {
    name: "Admin User",
    email: "admin@votingsystem.com",
    password: "admin123",
    role: "admin",
    isVerified: true,
    phone: "+1234567890",
    address: { street: "123 Admin Street", city: "City", state: "State", zipCode: "", country: "" },
  },
  {
    name: "John Doe",
    email: "john@example.com",
    password: "password123",
    role: "voter",
    isVerified: true,
    phone: "+1234567891",
    address: { street: "456 Voter Lane", city: "City", state: "State", zipCode: "", country: "" },
    dateOfBirth: "1990-01-15",
  },
  {
    name: "Jane Smith",
    email: "jane@example.com",
    password: "password123",
    role: "voter",
    isVerified: true,
    phone: "+1234567892",
    address: { street: "789 Voter Avenue", city: "City", state: "State", zipCode: "", country: "" },
    dateOfBirth: "1985-05-20",
  },
  {
    name: "Mike Johnson",
    email: "mike@example.com",
    password: "password123",
    role: "voter",
    isVerified: true,
    phone: "+1234567893",
    address: { street: "321 Voter Road", city: "City", state: "State", zipCode: "", country: "" },
    dateOfBirth: "1992-08-10",
  },
];

const sampleElections = [
  {
    title: "Student Council Election 2024",
    description: "Election for Student Council President and Vice President",
    startDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    endDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
    status: "draft",
    type: "general",
    settings: {
      allowAnonymousVoting: true,
      requireVoterVerification: true,
      showLiveResults: false,
    },
    eligibleVoters: [],
  },
  {
    title: "Class Representative Election",
    description: "Election for Class Representatives",
    startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 1 week from now
    endDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 days from now
    status: "draft",
    type: "general",
    settings: {
      allowAnonymousVoting: true,
      requireVoterVerification: true,
      showLiveResults: false,
    },
    eligibleVoters: [],
  },
  {
    title: "Sports Committee Election",
    description: "Election for Sports Committee Members",
    startDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
    endDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
    status: "completed",
    type: "general",
    settings: {
      allowAnonymousVoting: true,
      requireVoterVerification: true,
      showLiveResults: false,
    },
    eligibleVoters: [],
  },
];

const sampleCandidates = [
  {
    name: "Alice Johnson",
    email: "alice@example.com",
    party: "Progressive Party",
    position: "President",
    bio: "Experienced leader with 3 years in student government",
    manifesto:
      "I will focus on improving campus facilities and student welfare",
    phone: "+1234567894",
    address: "123 Candidate Street, City, State",
  },
  {
    name: "Bob Wilson",
    email: "bob@example.com",
    party: "Unity Party",
    position: "President",
    bio: "Passionate about bringing students together",
    manifesto: "My goal is to create a more inclusive campus environment",
    phone: "+1234567895",
    address: "456 Candidate Avenue, City, State",
  },
  {
    name: "Carol Davis",
    email: "carol@example.com",
    party: "Innovation Party",
    position: "Vice President",
    bio: "Tech-savvy leader focused on digital transformation",
    manifesto: "I will modernize our student services and communication",
    phone: "+1234567896",
    address: "789 Candidate Road, City, State",
  },
  {
    name: "David Brown",
    email: "david@example.com",
    party: "Heritage Party",
    position: "Vice President",
    bio: "Traditional values with modern approach",
    manifesto: "I will preserve our campus traditions while embracing change",
    phone: "+1234567897",
    address: "321 Candidate Lane, City, State",
  },
];

// Seed function (expects an existing MongoDB connection)
const seedDatabase = async () => {
  try {
    console.log("Starting database seeding...");

    // Clear existing data
    await User.deleteMany({});
    await Election.deleteMany({});
    await Candidate.deleteMany({});
    await Vote.deleteMany({});

    console.log("Cleared existing data");

    // Create users
    const hashedUsers = await Promise.all(
      sampleUsers.map(async (user) => {
        const hashedPassword = await bcrypt.hash(user.password, 12);
        return { ...user, password: hashedPassword };
      })
    );

    const createdUsers = await User.insertMany(hashedUsers);
    console.log(`Created ${createdUsers.length} users`);

    // Create elections
    const adminUser = createdUsers.find((user) => user.role === "admin");
    const electionsWithCreator = sampleElections.map((election) => ({
      ...election,
      createdBy: adminUser._id,
    }));
    const createdElections = await Election.insertMany(electionsWithCreator);
    console.log(`Created ${createdElections.length} elections`);

    // Create candidates and associate with elections
    const createdCandidates = [];
    for (let i = 0; i < sampleCandidates.length; i++) {
      const candidate = sampleCandidates[i];
      const electionIndex = Math.floor(i / 2); // Distribute candidates across elections
      const election = createdElections[electionIndex];

      const candidateData = {
        name: candidate.name,
        email: candidate.email,
        party: candidate.party,
        position: candidate.position,
        bio: candidate.bio,
        manifesto: candidate.manifesto,
        election: election._id,
        isActive: true,
        createdBy: adminUser._id,
        contactInfo: {
          phone: candidate.phone,
          website: undefined,
          socialMedia: {},
        },
      };

      const createdCandidate = await Candidate.create(candidateData);
      createdCandidates.push(createdCandidate);

      // Add candidate to election
      await Election.findByIdAndUpdate(election._id, {
        $push: { candidates: createdCandidate._id },
      });
    }

    console.log(`Created ${createdCandidates.length} candidates`);

    // Add all voters to all elections
    const voterIds = createdUsers
      .filter((user) => user.role === "voter")
      .map((user) => user._id);
    await Election.updateMany({}, { $set: { eligibleVoters: voterIds } });

    // Create some sample votes for completed election
    const completedElection = createdElections.find(
      (e) => e.status === "completed"
    );
    if (completedElection) {
      const voters = createdUsers.filter((user) => user.role === "voter");
      const candidates = createdCandidates.filter(
        (c) => c.election.toString() === completedElection._id.toString()
      );

      for (let i = 0; i < voters.length; i++) {
        const voter = voters[i];
        const candidate = candidates[i % candidates.length];

        await Vote.create({
          voter: voter._id,
          election: completedElection._id,
          candidate: candidate._id,
          voteValue: 1,
          isAnonymous: true,
          ipAddress: "127.0.0.1",
          userAgent: "Sample User Agent",
        });
      }

    // Update vote counts
      for (const candidate of candidates) {
        const voteCount = await Vote.countDocuments({
          candidate: candidate._id,
        });
      // Candidate schema uses "votes" field
      await Candidate.findByIdAndUpdate(candidate._id, { votes: voteCount });
      }

      // Update election total votes
      const totalVotes = await Vote.countDocuments({
        election: completedElection._id,
      });
      await Election.findByIdAndUpdate(completedElection._id, { totalVotes });
    }

    console.log("Database seeded successfully!");
    console.log("\nSample Login Credentials:");
    console.log("Admin: admin@votingsystem.com / admin123");
    console.log("Voter: john@example.com / password123");
    console.log("Voter: jane@example.com / password123");
    console.log("Voter: mike@example.com / password123");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
};

module.exports = { seedDatabase };
