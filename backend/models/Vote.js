const mongoose = require("mongoose");

const voteSchema = new mongoose.Schema(
  {
    voter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    election: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Election",
      required: true,
    },
    candidate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Candidate",
      required: true,
    },
    voteValue: {
      type: Number,
      default: 1,
      min: 1,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    ipAddress: {
      type: String,
      required: true,
    },
    userAgent: {
      type: String,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    verificationCode: {
      type: String,
      unique: true,
      sparse: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure one vote per voter per election
voteSchema.index({ voter: 1, election: 1 }, { unique: true });

// Method to generate verification code
voteSchema.methods.generateVerificationCode = function () {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  this.verificationCode = result;
  return result;
};

// Method to verify vote
voteSchema.methods.verifyVote = function (code) {
  if (this.verificationCode === code) {
    this.isVerified = true;
    return this.save();
  }
  throw new Error("Invalid verification code");
};

// Static method to get vote statistics for an election
voteSchema.statics.getElectionStats = async function (electionId) {
  const stats = await this.aggregate([
    { $match: { election: new mongoose.Types.ObjectId(electionId) } },
    {
      $group: {
        _id: "$candidate",
        totalVotes: { $sum: "$voteValue" },
        voteCount: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: "candidates",
        localField: "_id",
        foreignField: "_id",
        as: "candidate",
      },
    },
    {
      $unwind: "$candidate",
    },
    {
      $project: {
        candidateId: "$_id",
        candidateName: "$candidate.name",
        candidateParty: "$candidate.party",
        position: "$candidate.position",
        totalVotes: 1,
        voteCount: 1,
      },
    },
    {
      $sort: { totalVotes: -1 },
    },
  ]);

  return stats;
};

// Static method to check if user has voted in election
voteSchema.statics.hasUserVoted = async function (userId, electionId) {
  const vote = await this.findOne({ voter: userId, election: electionId });
  return !!vote;
};

// Static method to get user's vote for an election
voteSchema.statics.getUserVote = async function (userId, electionId) {
  return await this.findOne({ voter: userId, election: electionId })
    .populate("candidate", "name party position")
    .populate("election", "title");
};

module.exports = mongoose.model("Vote", voteSchema);
