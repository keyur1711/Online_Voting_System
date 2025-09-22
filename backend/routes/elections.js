const express = require("express");
const { body, validationResult } = require("express-validator");
const Election = require("../models/Election");
const Candidate = require("../models/Candidate");
const Vote = require("../models/Vote");
const { auth, adminAuth, voterAuth } = require("../middleware/auth");

const router = express.Router();

// @route   GET /api/elections
// @desc    Get all elections
// @access  Public
router.get("/", async (req, res) => {
  try {
    const { status, type, page = 1, limit = 10 } = req.query;
    const query = {};

    if (status) query.status = status;
    if (type) query.type = type;

    const elections = await Election.find(query)
      .populate("candidates", "name party position votes")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Election.countDocuments(query);

    res.json({
      elections,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    console.error("Get elections error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/elections/active
// @desc    Get active elections
// @access  Public
router.get("/active", async (req, res) => {
  try {
    const now = new Date();
    const elections = await Election.find({
      status: "active",
      startDate: { $lte: now },
      endDate: { $gte: now },
    })
      .populate("candidates", "name party position votes photo")
      .populate("createdBy", "name")
      .sort({ endDate: 1 });

    res.json(elections);
  } catch (error) {
    console.error("Get active elections error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/elections/:id
// @desc    Get single election
// @access  Public
router.get("/:id", async (req, res) => {
  try {
    const election = await Election.findById(req.params.id)
      .populate(
        "candidates",
        "name party position bio manifesto photo votes contactInfo"
      )
      .populate("createdBy", "name email")
      .populate("eligibleVoters", "name email voterId");

    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    res.json(election);
  } catch (error) {
    console.error("Get election error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   POST /api/elections
// @desc    Create new election
// @access  Private (Admin only)
router.post(
  "/",
  auth,
  adminAuth,
  [
    body("title")
      .trim()
      .isLength({ min: 5 })
      .withMessage("Title must be at least 5 characters"),
    body("description")
      .trim()
      .isLength({ min: 10 })
      .withMessage("Description must be at least 10 characters"),
    body("startDate")
      .isISO8601()
      .withMessage("Please provide a valid start date"),
    body("endDate").isISO8601().withMessage("Please provide a valid end date"),
    body("type")
      .isIn(["general", "presidential", "local", "referendum"])
      .withMessage("Invalid election type"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        title,
        description,
        startDate,
        endDate,
        type,
        maxVotesPerUser = 1,
        allowMultipleCandidates = false,
        settings = {},
      } = req.body;

      // Validate dates
      const start = new Date(startDate);
      const end = new Date(endDate);

      if (end <= start) {
        return res
          .status(400)
          .json({ message: "End date must be after start date" });
      }

      const election = new Election({
        title,
        description,
        startDate: start,
        endDate: end,
        type,
        maxVotesPerUser,
        allowMultipleCandidates,
        settings: {
          requireVoterVerification: true,
          allowAnonymousVoting: false,
          showLiveResults: false,
          ...settings,
        },
        createdBy: req.user._id,
      });

      await election.save();

      res.status(201).json({
        message: "Election created successfully",
        election,
      });
    } catch (error) {
      console.error("Create election error:", error);
      res
        .status(500)
        .json({ message: "Server error during election creation" });
    }
  }
);

// @route   PUT /api/elections/:id
// @desc    Update election
// @access  Private (Admin only)
router.put(
  "/:id",
  auth,
  adminAuth,
  [
    body("title")
      .optional()
      .trim()
      .isLength({ min: 5 })
      .withMessage("Title must be at least 5 characters"),
    body("description")
      .optional()
      .trim()
      .isLength({ min: 10 })
      .withMessage("Description must be at least 10 characters"),
    body("startDate")
      .optional()
      .isISO8601()
      .withMessage("Please provide a valid start date"),
    body("endDate")
      .optional()
      .isISO8601()
      .withMessage("Please provide a valid end date"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const election = await Election.findById(req.params.id);
      if (!election) {
        return res.status(404).json({ message: "Election not found" });
      }

      // Don't allow updates if election is active or completed
      if (election.status === "active" || election.status === "completed") {
        return res
          .status(400)
          .json({ message: "Cannot update active or completed election" });
      }

      const updateData = req.body;

      // Validate dates if provided
      if (updateData.startDate || updateData.endDate) {
        const start = new Date(updateData.startDate || election.startDate);
        const end = new Date(updateData.endDate || election.endDate);

        if (end <= start) {
          return res
            .status(400)
            .json({ message: "End date must be after start date" });
        }
      }

      const updatedElection = await Election.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      ).populate("candidates", "name party position votes");

      res.json({
        message: "Election updated successfully",
        election: updatedElection,
      });
    } catch (error) {
      console.error("Update election error:", error);
      res.status(500).json({ message: "Server error during election update" });
    }
  }
);

// @route   DELETE /api/elections/:id
// @desc    Delete election
// @access  Private (Admin only)
router.delete("/:id", auth, adminAuth, async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    // Don't allow deletion if election is active or has votes
    if (election.status === "active" || election.totalVotes > 0) {
      return res
        .status(400)
        .json({
          message: "Cannot delete active election or election with votes",
        });
    }

    // Delete associated candidates
    await Candidate.deleteMany({ election: election._id });

    await Election.findByIdAndDelete(req.params.id);

    res.json({ message: "Election deleted successfully" });
  } catch (error) {
    console.error("Delete election error:", error);
    res.status(500).json({ message: "Server error during election deletion" });
  }
});

// @route   POST /api/elections/:id/start
// @desc    Start election
// @access  Private (Admin only)
router.post("/:id/start", auth, adminAuth, async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    if (election.candidates.length === 0) {
      return res
        .status(400)
        .json({ message: "Cannot start election without candidates" });
    }

    await election.startElection();

    res.json({
      message: "Election started successfully",
      election,
    });
  } catch (error) {
    console.error("Start election error:", error);
    res.status(500).json({ message: "Server error during election start" });
  }
});

// @route   POST /api/elections/:id/end
// @desc    End election
// @access  Private (Admin only)
router.post("/:id/end", auth, adminAuth, async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    await election.endElection();

    res.json({
      message: "Election ended successfully",
      election,
    });
  } catch (error) {
    console.error("End election error:", error);
    res.status(500).json({ message: "Server error during election end" });
  }
});

// @route   GET /api/elections/:id/results
// @desc    Get election results
// @access  Public
router.get("/:id/results", async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    // Only show results if election has ended or results are published
    if (election.status !== "completed" && !election.results.isPublished) {
      return res.status(403).json({ message: "Results not available yet" });
    }

    const stats = await Vote.getElectionStats(election._id);
    const totalVotes = stats.reduce((sum, stat) => sum + stat.totalVotes, 0);

    res.json({
      election: {
        id: election._id,
        title: election.title,
        type: election.type,
        totalVotes: totalVotes,
        totalVoters: election.eligibleVoters.length,
      },
      results: stats.map((stat) => ({
        ...stat,
        percentage:
          totalVotes > 0
            ? ((stat.totalVotes / totalVotes) * 100).toFixed(2)
            : 0,
      })),
    });
  } catch (error) {
    console.error("Get results error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   POST /api/elections/:id/publish-results
// @desc    Publish election results
// @access  Private (Admin only)
router.post("/:id/publish-results", auth, adminAuth, async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    if (election.status !== "completed") {
      return res
        .status(400)
        .json({ message: "Can only publish results for completed elections" });
    }

    election.results.isPublished = true;
    election.results.publishedAt = new Date();

    // Find winner
    const stats = await Vote.getElectionStats(election._id);
    if (stats.length > 0) {
      election.results.winner = stats[0]._id;
      election.results.totalVotesCast = stats.reduce(
        (sum, stat) => sum + stat.totalVotes,
        0
      );
    }

    await election.save();

    res.json({
      message: "Results published successfully",
      election,
    });
  } catch (error) {
    console.error("Publish results error:", error);
    res
      .status(500)
      .json({ message: "Server error during results publication" });
  }
});

// @route   GET /api/elections/:id/export-results
// @desc    Export election results as CSV
// @access  Private (Admin only)
router.get("/:id/export-results", auth, adminAuth, async (req, res) => {
  try {
    const election = await Election.findById(req.params.id);
    if (!election) {
      return res.status(404).json({ message: "Election not found" });
    }

    const stats = await Vote.getElectionStats(election._id);
    const totalVotes = stats.reduce((sum, stat) => sum + stat.totalVotes, 0);

    // Create CSV content
    let csvContent = "Rank,Candidate Name,Party,Position,Votes,Percentage\n";
    
    stats.forEach((stat, index) => {
      const percentage = totalVotes > 0 ? ((stat.totalVotes / totalVotes) * 100).toFixed(2) : 0;
      csvContent += `${index + 1},"${stat.candidateName}","${stat.candidateParty}","${stat.position}",${stat.totalVotes},${percentage}%\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="election-${election.title}-results.csv"`);
    res.send(csvContent);
  } catch (error) {
    console.error("Export results error:", error);
    res.status(500).json({ message: "Server error during results export" });
  }
});

module.exports = router;
