const express = require("express");
const { body, validationResult } = require("express-validator");
const Vote = require("../models/Vote");
const Election = require("../models/Election");
const Candidate = require("../models/Candidate");
const User = require("../models/User");
const { auth, voterAuth } = require("../middleware/auth");

const router = express.Router();

// @route   POST /api/votes
// @desc    Cast a vote
// @access  Private (Voter only)
router.post(
  "/",
  auth,
  voterAuth,
  [
    body("election")
      .isMongoId()
      .withMessage("Please provide a valid election ID"),
    body("candidate")
      .isMongoId()
      .withMessage("Please provide a valid candidate ID"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { election: electionId, candidate: candidateId } = req.body;
      const voterId = req.user._id;

      // Check if election exists and is active
      const election = await Election.findById(electionId);
      if (!election) {
        return res.status(404).json({ message: "Election not found" });
      }

      if (election.status !== "active") {
        return res
          .status(400)
          .json({ message: "Election is not currently active" });
      }

      // Check if election is within voting period
      const now = new Date();
      if (now < election.startDate || now > election.endDate) {
        return res
          .status(400)
          .json({ message: "Voting period has not started or has ended" });
      }

      // Check if candidate exists and belongs to this election
      const candidate = await Candidate.findOne({
        _id: candidateId,
        election: electionId,
      });
      if (!candidate) {
        return res
          .status(404)
          .json({ message: "Candidate not found for this election" });
      }

      // Check if user has already voted in this election
      const existingVote = await Vote.findOne({
        voter: voterId,
        election: electionId,
      });
      if (existingVote) {
        return res
          .status(400)
          .json({ message: "You have already voted in this election" });
      }

      // Check if user is eligible to vote (if eligibleVoters is specified)
      if (election.eligibleVoters.length > 0) {
        const isEligible = election.eligibleVoters.some(
          (id) => id.toString() === voterId.toString()
        );
        if (!isEligible) {
          return res
            .status(403)
            .json({ message: "You are not eligible to vote in this election" });
        }
      }

      // Create vote
      const vote = new Vote({
        voter: voterId,
        election: electionId,
        candidate: candidateId,
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get("User-Agent"),
        isAnonymous: election.settings.allowAnonymousVoting,
      });

      // Generate verification code if required
      if (election.settings.requireVoterVerification) {
        vote.generateVerificationCode();
      }

      await vote.save();

      // Update candidate vote count
      await candidate.incrementVotes();

      // Update election total votes
      await Election.findByIdAndUpdate(electionId, { $inc: { totalVotes: 1 } });

      // Update user's voting status
      await User.findByIdAndUpdate(voterId, {
        $set: { hasVoted: true },
        $addToSet: { votedElections: electionId },
      });

      res.status(201).json({
        message: "Vote cast successfully",
        vote: {
          id: vote._id,
          election: vote.election,
          candidate: vote.candidate,
          timestamp: vote.timestamp,
          verificationCode: vote.verificationCode,
          isVerified: vote.isVerified,
        },
      });
    } catch (error) {
      console.error("Cast vote error:", error);
      res.status(500).json({ message: "Server error during voting" });
    }
  }
);

// @route   GET /api/votes/my-votes
// @desc    Get user's votes
// @access  Private (Voter only)
router.get("/my-votes", auth, voterAuth, async (req, res) => {
  try {
    const votes = await Vote.find({ voter: req.user._id })
      .populate("election", "title type status startDate endDate")
      .populate("candidate", "name party position")
      .sort({ timestamp: -1 });

    res.json(votes);
  } catch (error) {
    console.error("Get my votes error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/votes/election/:electionId
// @desc    Get votes for specific election (admin only)
// @access  Private (Admin only)
router.get("/election/:electionId", auth, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Access denied. Admin role required." });
    }

    const { page = 1, limit = 50 } = req.query;
    const votes = await Vote.find({ election: req.params.electionId })
      .populate("voter", "name email voterId")
      .populate("candidate", "name party position")
      .sort({ timestamp: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Vote.countDocuments({
      election: req.params.electionId,
    });

    res.json({
      votes,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    console.error("Get election votes error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/votes/election/:electionId/stats
// @desc    Get voting statistics for election
// @access  Public
router.get("/election/:electionId/stats", async (req, res) => {
  try {
    const election = await Election.findById(req.params.electionId);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    const stats = await Vote.getElectionStats(req.params.electionId);
    const totalVotes = stats.reduce((sum, stat) => sum + stat.totalVotes, 0);

    res.json({
      election: {
        id: election._id,
        title: election.title,
        totalVotes,
        eligibleVoters: election.eligibleVoters.length,
        status: election.status,
      },
      candidateStats: stats.map((stat) => ({
        ...stat,
        percentage:
          totalVotes > 0
            ? ((stat.totalVotes / totalVotes) * 100).toFixed(2)
            : 0,
      })),
    });
  } catch (error) {
    console.error("Get voting stats error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   POST /api/votes/:voteId/verify
// @desc    Verify a vote
// @access  Private (Voter only)
router.post(
  "/:voteId/verify",
  auth,
  voterAuth,
  [
    body("verificationCode")
      .notEmpty()
      .withMessage("Verification code is required"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { verificationCode } = req.body;
      const vote = await Vote.findOne({
        _id: req.params.voteId,
        voter: req.user._id,
      });

      if (!vote) {
        return res.status(404).json({ message: "Vote not found" });
      }

      if (vote.isVerified) {
        return res.status(400).json({ message: "Vote is already verified" });
      }

      await vote.verifyVote(verificationCode);

      res.json({
        message: "Vote verified successfully",
        vote: {
          id: vote._id,
          isVerified: vote.isVerified,
          timestamp: vote.timestamp,
        },
      });
    } catch (error) {
      console.error("Verify vote error:", error);
      res
        .status(500)
        .json({ message: "Server error during vote verification" });
    }
  }
);

// @route   GET /api/votes/:voteId
// @desc    Get specific vote details
// @access  Private (Voter only)
router.get("/:voteId", auth, voterAuth, async (req, res) => {
  try {
    const vote = await Vote.findOne({
      _id: req.params.voteId,
      voter: req.user._id,
    })
      .populate("election", "title type status")
      .populate("candidate", "name party position");

    if (!vote) {
      return res.status(404).json({ message: "Vote not found" });
    }

    res.json(vote);
  } catch (error) {
    console.error("Get vote error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   DELETE /api/votes/:voteId
// @desc    Delete a vote (only if election is still active and within time limit)
// @access  Private (Voter only)
router.delete("/:voteId", auth, voterAuth, async (req, res) => {
  try {
    const vote = await Vote.findOne({
      _id: req.params.voteId,
      voter: req.user._id,
    }).populate("election");

    if (!vote) {
      return res.status(404).json({ message: "Vote not found" });
    }

    // Check if election is still active
    if (vote.election.status !== "active") {
      return res
        .status(400)
        .json({ message: "Cannot delete vote for inactive election" });
    }

    // Check if within deletion time limit (e.g., 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    if (vote.timestamp < oneHourAgo) {
      return res
        .status(400)
        .json({ message: "Vote deletion time limit exceeded" });
    }

    // Update candidate vote count
    await Candidate.findByIdAndUpdate(vote.candidate, { $inc: { votes: -1 } });

    // Update election total votes
    await Election.findByIdAndUpdate(vote.election._id, {
      $inc: { totalVotes: -1 },
    });

    // Update user's voting status
    await User.findByIdAndUpdate(vote.voter, {
      $set: { hasVoted: false },
      $pull: { votedElections: vote.election._id },
    });

    await Vote.findByIdAndDelete(req.params.voteId);

    res.json({ message: "Vote deleted successfully" });
  } catch (error) {
    console.error("Delete vote error:", error);
    res.status(500).json({ message: "Server error during vote deletion" });
  }
});

// @route   GET /api/votes/check/:electionId
// @desc    Check if user has voted in specific election
// @access  Private (Voter only)
router.get("/check/:electionId", auth, voterAuth, async (req, res) => {
  try {
    const hasVoted = await Vote.hasUserVoted(
      req.user._id,
      req.params.electionId
    );
    const userVote = hasVoted
      ? await Vote.getUserVote(req.user._id, req.params.electionId)
      : null;

    res.json({
      hasVoted,
      vote: userVote,
    });
  } catch (error) {
    console.error("Check vote status error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
