const mongoose = require("mongoose");

const candidateSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please provide candidate name"],
      trim: true,
      maxlength: [100, "Name cannot be more than 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Please provide candidate email"],
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please provide a valid email",
      ],
    },
    party: {
      type: String,
      required: [true, "Please provide party affiliation"],
      trim: true,
      maxlength: [100, "Party name cannot be more than 100 characters"],
    },
    position: {
      type: String,
      required: [true, "Please provide position running for"],
      trim: true,
      maxlength: [100, "Position cannot be more than 100 characters"],
    },
    bio: {
      type: String,
      required: [true, "Please provide candidate biography"],
      trim: true,
      maxlength: [1000, "Biography cannot be more than 1000 characters"],
    },
    manifesto: {
      type: String,
      required: [true, "Please provide candidate manifesto"],
      trim: true,
      maxlength: [2000, "Manifesto cannot be more than 2000 characters"],
    },
    photo: {
      type: String,
      default: "",
    },
    contactInfo: {
      phone: {
        type: String,
        match: [/^\+?[\d\s-()]+$/, "Please provide a valid phone number"],
      },
      website: {
        type: String,
        match: [/^https?:\/\/.+/, "Please provide a valid website URL"],
      },
      socialMedia: {
        twitter: String,
        facebook: String,
        linkedin: String,
      },
    },
    election: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Election",
      required: true,
    },
    votes: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    endorsements: [
      {
        organization: String,
        description: String,
        date: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    achievements: [
      {
        title: String,
        description: String,
        year: Number,
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Virtual for vote percentage
candidateSchema.virtual("votePercentage").get(function () {
  if (this.election && this.election.totalVotes > 0) {
    return ((this.votes / this.election.totalVotes) * 100).toFixed(2);
  }
  return 0;
});

// Method to increment votes
candidateSchema.methods.incrementVotes = function () {
  this.votes += 1;
  return this.save();
};

// Method to decrement votes
candidateSchema.methods.decrementVotes = function () {
  if (this.votes > 0) {
    this.votes -= 1;
    return this.save();
  }
  throw new Error("Cannot decrement votes below zero");
};

// Method to add endorsement
candidateSchema.methods.addEndorsement = function (organization, description) {
  this.endorsements.push({
    organization,
    description,
    date: new Date(),
  });
  return this.save();
};

// Method to add achievement
candidateSchema.methods.addAchievement = function (title, description, year) {
  this.achievements.push({
    title,
    description,
    year,
  });
  return this.save();
};

// Enforce unique candidate email per election (not globally)
candidateSchema.index({ email: 1, election: 1 }, { unique: true });

module.exports = mongoose.model("Candidate", candidateSchema);
