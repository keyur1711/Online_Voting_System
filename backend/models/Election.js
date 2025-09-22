const mongoose = require("mongoose");

const electionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please provide election title"],
      trim: true,
      maxlength: [100, "Title cannot be more than 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Please provide election description"],
      trim: true,
      maxlength: [500, "Description cannot be more than 500 characters"],
    },
    startDate: {
      type: Date,
      required: [true, "Please provide start date"],
      validate: {
        validator: function (value) {
          // Allow past start dates, only ensure it's a valid date
          return value instanceof Date && !isNaN(value.getTime());
        },
        message: "Please provide a valid start date",
      },
    },
    endDate: {
      type: Date,
      required: [true, "Please provide end date"],
      validate: {
        validator: function (value) {
          return value > this.startDate;
        },
        message: "End date must be after start date",
      },
    },
    status: {
      type: String,
      enum: ["draft", "active", "completed", "cancelled"],
      default: "draft",
    },
    type: {
      type: String,
      enum: ["general", "presidential", "local", "referendum"],
      required: [true, "Please specify election type"],
    },
    maxVotesPerUser: {
      type: Number,
      default: 1,
      min: 1,
    },
    allowMultipleCandidates: {
      type: Boolean,
      default: false,
    },
    candidates: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Candidate",
      },
    ],
    totalVotes: {
      type: Number,
      default: 0,
    },
    eligibleVoters: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    results: {
      isPublished: {
        type: Boolean,
        default: false,
      },
      publishedAt: Date,
      winner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Candidate",
      },
      totalVotesCast: {
        type: Number,
        default: 0,
      },
    },
    settings: {
      requireVoterVerification: {
        type: Boolean,
        default: true,
      },
      allowAnonymousVoting: {
        type: Boolean,
        default: false,
      },
      showLiveResults: {
        type: Boolean,
        default: false,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for checking if election is active
electionSchema.virtual("isActive").get(function () {
  const now = new Date();
  return (
    this.status === "active" && now >= this.startDate && now <= this.endDate
  );
});

// Virtual for checking if election has ended
electionSchema.virtual("hasEnded").get(function () {
  const now = new Date();
  return now > this.endDate;
});

// Method to start election
electionSchema.methods.startElection = function () {
  if (this.status === "draft" && this.candidates.length > 0) {
    this.status = "active";
    return this.save();
  }
  throw new Error(
    "Cannot start election: must be in draft status and have candidates"
  );
};

// Method to end election
electionSchema.methods.endElection = function () {
  if (this.status === "active") {
    this.status = "completed";
    return this.save();
  }
  throw new Error("Cannot end election: must be in active status");
};

// Method to add candidate
electionSchema.methods.addCandidate = function (candidateId) {
  if (!this.candidates.includes(candidateId)) {
    this.candidates.push(candidateId);
    return this.save();
  }
  throw new Error("Candidate already added to this election");
};

// Method to remove candidate
electionSchema.methods.removeCandidate = function (candidateId) {
  this.candidates = this.candidates.filter((id) => !id.equals(candidateId));
  return this.save();
};

module.exports = mongoose.model("Election", electionSchema);
