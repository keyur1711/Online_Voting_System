const express = require("express");
const { body, validationResult } = require("express-validator");
const Candidate = require("../models/Candidate");
const Election = require("../models/Election");
const { auth, adminAuth, voterAuth } = require("../middleware/auth");

const router = express.Router();

// @route   GET /api/candidates
// @desc    Get all candidates
// @access  Public
router.get("/", async (req, res) => {
  try {
    const { election, party, position, page = 1, limit = 10 } = req.query;
    const query = { isActive: true };

    if (election) query.election = election;
    if (party) query.party = new RegExp(party, "i");
    if (position) query.position = new RegExp(position, "i");

    const candidates = await Candidate.find(query)
      .populate("election", "title type status startDate endDate")
      .populate("createdBy", "name email")
      .sort({ votes: -1, createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Candidate.countDocuments(query);

    res.json({
      candidates,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    console.error("Get candidates error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/candidates/:id
// @desc    Get single candidate
// @access  Public
router.get("/:id", async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id)
      .populate("election", "title type status startDate endDate")
      .populate("createdBy", "name email");

    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }

    res.json(candidate);
  } catch (error) {
    console.error("Get candidate error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   POST /api/candidates
// @desc    Create new candidate
// @access  Private (Admin only)
router.post(
  "/",
  auth,
  adminAuth,
  [
    body("name")
      .trim()
      .isLength({ min: 2 })
      .withMessage("Name must be at least 2 characters"),
    body("email")
      .isEmail()
      .normalizeEmail()
      .withMessage("Please provide a valid email"),
    body("party")
      .trim()
      .isLength({ min: 2 })
      .withMessage("Party must be at least 2 characters"),
    body("position")
      .trim()
      .isLength({ min: 2 })
      .withMessage("Position must be at least 2 characters"),
    body("bio")
      .trim()
      .isLength({ min: 10 })
      .withMessage("Bio must be at least 10 characters"),
    body("manifesto")
      .trim()
      .isLength({ min: 20 })
      .withMessage("Manifesto must be at least 20 characters"),
    body("election")
      .isMongoId()
      .withMessage("Please provide a valid election ID"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        name,
        email,
        party,
        position,
        bio,
        manifesto,
        election,
        contactInfo,
        achievements = [],
      } = req.body;

      // Check if election exists and is in draft status
      const electionDoc = await Election.findById(election);
      if (!electionDoc) {
        return res.status(404).json({ message: "Election not found" });
      }

      if (electionDoc.status !== "draft") {
        return res
          .status(400)
          .json({ message: "Can only add candidates to draft elections" });
      }

      const candidate = new Candidate({
        name,
        email,
        party,
        position,
        bio,
        manifesto,
        election,
        contactInfo,
        achievements,
        createdBy: req.user._id,
      });

      try {
        await candidate.save();
      } catch (err) {
        // Handle duplicate key error from unique index (email+election)
        if (err && err.code === 11000) {
          return res.status(400).json({ message: "Candidate already exists for this election" });
        }
        throw err;
      }

      // Add candidate to election
      await electionDoc.addCandidate(candidate._id);

      // Auto-activate election if time window includes now
      const now = new Date();
      if (
        electionDoc.status === "draft" &&
        now >= new Date(electionDoc.startDate) &&
        now <= new Date(electionDoc.endDate)
      ) {
        await electionDoc.startElection();
      }

      res.status(201).json({
        message: "Candidate created successfully",
        candidate,
      });
    } catch (error) {
      console.error("Create candidate error:", error);
      res
        .status(500)
        .json({ message: "Server error during candidate creation" });
    }
  }
);

// @route   PUT /api/candidates/:id
// @desc    Update candidate
// @access  Private (Admin only)
router.put(
  "/:id",
  auth,
  adminAuth,
  [
    body("name")
      .optional()
      .trim()
      .isLength({ min: 2 })
      .withMessage("Name must be at least 2 characters"),
    body("email")
      .optional()
      .isEmail()
      .normalizeEmail()
      .withMessage("Please provide a valid email"),
    body("party")
      .optional()
      .trim()
      .isLength({ min: 2 })
      .withMessage("Party must be at least 2 characters"),
    body("position")
      .optional()
      .trim()
      .isLength({ min: 2 })
      .withMessage("Position must be at least 2 characters"),
    body("bio")
      .optional()
      .trim()
      .isLength({ min: 10 })
      .withMessage("Bio must be at least 10 characters"),
    body("manifesto")
      .optional()
      .trim()
      .isLength({ min: 20 })
      .withMessage("Manifesto must be at least 20 characters"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const candidate = await Candidate.findById(req.params.id);
      if (!candidate) {
        return res.status(404).json({ message: "Candidate not found" });
      }

      // Check if election is in draft status
      const election = await Election.findById(candidate.election);
      if (election.status !== "draft") {
        return res
          .status(400)
          .json({ message: "Cannot update candidate for non-draft election" });
      }

      const updateData = req.body;
      const updatedCandidate = await Candidate.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      ).populate("election", "title type status");

      res.json({
        message: "Candidate updated successfully",
        candidate: updatedCandidate,
      });
    } catch (error) {
      console.error("Update candidate error:", error);
      res.status(500).json({ message: "Server error during candidate update" });
    }
  }
);

// @route   DELETE /api/candidates/:id
// @desc    Delete candidate
// @access  Private (Admin only)
router.delete("/:id", auth, adminAuth, async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }

    // Check if election is in draft status
    const election = await Election.findById(candidate.election);
    if (election.status !== "draft") {
      return res
        .status(400)
        .json({ message: "Cannot delete candidate for non-draft election" });
    }

    // Remove candidate from election
    await election.removeCandidate(candidate._id);

    await Candidate.findByIdAndDelete(req.params.id);

    res.json({ message: "Candidate deleted successfully" });
  } catch (error) {
    console.error("Delete candidate error:", error);
    res.status(500).json({ message: "Server error during candidate deletion" });
  }
});

// @route   POST /api/candidates/:id/endorse
// @desc    Add endorsement to candidate
// @access  Private (Admin only)
router.post(
  "/:id/endorse",
  auth,
  adminAuth,
  [
    body("organization")
      .trim()
      .isLength({ min: 2 })
      .withMessage("Organization must be at least 2 characters"),
    body("description")
      .trim()
      .isLength({ min: 10 })
      .withMessage("Description must be at least 10 characters"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const candidate = await Candidate.findById(req.params.id);
      if (!candidate) {
        return res.status(404).json({ message: "Candidate not found" });
      }

      const { organization, description } = req.body;
      await candidate.addEndorsement(organization, description);

      res.json({
        message: "Endorsement added successfully",
        candidate,
      });
    } catch (error) {
      console.error("Add endorsement error:", error);
      res
        .status(500)
        .json({ message: "Server error during endorsement addition" });
    }
  }
);

// @route   POST /api/candidates/:id/achievement
// @desc    Add achievement to candidate
// @access  Private (Admin only)
router.post(
  "/:id/achievement",
  auth,
  adminAuth,
  [
    body("title")
      .trim()
      .isLength({ min: 2 })
      .withMessage("Title must be at least 2 characters"),
    body("description")
      .trim()
      .isLength({ min: 10 })
      .withMessage("Description must be at least 10 characters"),
    body("year")
      .isInt({ min: 1900, max: new Date().getFullYear() })
      .withMessage("Please provide a valid year"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const candidate = await Candidate.findById(req.params.id);
      if (!candidate) {
        return res.status(404).json({ message: "Candidate not found" });
      }

      const { title, description, year } = req.body;
      await candidate.addAchievement(title, description, year);

      res.json({
        message: "Achievement added successfully",
        candidate,
      });
    } catch (error) {
      console.error("Add achievement error:", error);
      res
        .status(500)
        .json({ message: "Server error during achievement addition" });
    }
  }
);

// @route   GET /api/candidates/election/:electionId
// @desc    Get candidates for specific election
// @access  Public
router.get("/election/:electionId", async (req, res) => {
  try {
    const candidates = await Candidate.find({
      election: req.params.electionId,
      isActive: true,
    })
      .populate("election", "title type status startDate endDate")
      .sort({ votes: -1 });

    res.json(candidates);
  } catch (error) {
    console.error("Get election candidates error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   PUT /api/candidates/:id/toggle-status
// @desc    Toggle candidate active status
// @access  Private (Admin only)
router.put("/:id/toggle-status", auth, adminAuth, async (req, res) => {
  try {
    const candidate = await Candidate.findById(req.params.id);
    if (!candidate) {
      return res.status(404).json({ message: "Candidate not found" });
    }

    candidate.isActive = !candidate.isActive;
    await candidate.save();

    res.json({
      message: `Candidate ${
        candidate.isActive ? "activated" : "deactivated"
      } successfully`,
      candidate,
    });
  } catch (error) {
    console.error("Toggle candidate status error:", error);
    res.status(500).json({ message: "Server error during status toggle" });
  }
});

module.exports = router;
