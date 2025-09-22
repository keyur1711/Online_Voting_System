const express = require("express");
const { body, validationResult } = require("express-validator");
const User = require("../models/User");
const Election = require("../models/Election");
const Vote = require("../models/Vote");
const { auth, adminAuth } = require("../middleware/auth");

const router = express.Router();

// @route   GET /api/users
// @desc    Get all users (admin only)
// @access  Private (Admin only)
router.get("/", auth, adminAuth, async (req, res) => {
  try {
    const { role, page = 1, limit = 10, search } = req.query;
    const query = {};

    if (role) query.role = role;
    if (search) {
      query.$or = [
        { name: new RegExp(search, "i") },
        { email: new RegExp(search, "i") },
        { voterId: new RegExp(search, "i") },
      ];
    }

    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total,
    });
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   GET /api/users/:id
// @desc    Get single user
// @access  Private (Admin only)
router.get("/:id", auth, adminAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password")
      .populate("votedElections", "title type status");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   PUT /api/users/:id
// @desc    Update user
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
    body("role")
      .optional()
      .isIn(["voter", "admin"])
      .withMessage("Invalid role"),
    body("phone")
      .optional()
      .matches(/^\+?[\d\s-()]+$/)
      .withMessage("Please provide a valid phone number"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const updateData = req.body;
      const updatedUser = await User.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true, runValidators: true }
      ).select("-password");

      res.json({
        message: "User updated successfully",
        user: updatedUser,
      });
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ message: "Server error during user update" });
    }
  }
);

// @route   DELETE /api/users/:id
// @desc    Delete user
// @access  Private (Admin only)
router.delete("/:id", auth, adminAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if user has voted
    if (user.hasVoted) {
      return res
        .status(400)
        .json({ message: "Cannot delete user who has voted" });
    }

    // Delete user's votes
    await Vote.deleteMany({ voter: user._id });

    await User.findByIdAndDelete(req.params.id);

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ message: "Server error during user deletion" });
  }
});

// @route   PUT /api/users/:id/role
// @desc    Update user role
// @access  Private (Admin only)
router.put(
  "/:id/role",
  auth,
  adminAuth,
  [body("role").isIn(["voter", "admin"]).withMessage("Invalid role")],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      user.role = req.body.role;
      await user.save();

      res.json({
        message: "User role updated successfully",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      console.error("Update user role error:", error);
      res.status(500).json({ message: "Server error during role update" });
    }
  }
);

// @route   PUT /api/users/:id/verify
// @desc    Verify user
// @access  Private (Admin only)
router.put("/:id/verify", auth, adminAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.isVerified = true;
    await user.save();

    res.json({
      message: "User verified successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    console.error("Verify user error:", error);
    res.status(500).json({ message: "Server error during user verification" });
  }
});

// @route   GET /api/users/:id/votes
// @desc    Get user's voting history
// @access  Private (Admin only)
router.get("/:id/votes", auth, adminAuth, async (req, res) => {
  try {
    const votes = await Vote.find({ voter: req.params.id })
      .populate("election", "title type status startDate endDate")
      .populate("candidate", "name party position")
      .sort({ timestamp: -1 });

    res.json(votes);
  } catch (error) {
    console.error("Get user votes error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// @route   POST /api/users/:id/eligible-elections
// @desc    Add user to eligible voters for elections
// @access  Private (Admin only)
router.post(
  "/:id/eligible-elections",
  auth,
  adminAuth,
  [
    body("electionIds").isArray().withMessage("Election IDs must be an array"),
    body("electionIds.*").isMongoId().withMessage("Invalid election ID"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { electionIds } = req.body;
      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Verify all elections exist
      const elections = await Election.find({ _id: { $in: electionIds } });
      if (elections.length !== electionIds.length) {
        return res
          .status(400)
          .json({ message: "One or more elections not found" });
      }

      // Add user to eligible voters for each election
      for (const electionId of electionIds) {
        await Election.findByIdAndUpdate(electionId, {
          $addToSet: { eligibleVoters: user._id },
        });
      }

      res.json({
        message: "User added to eligible voters for elections successfully",
        electionsAdded: electionIds.length,
      });
    } catch (error) {
      console.error("Add eligible elections error:", error);
      res
        .status(500)
        .json({ message: "Server error during eligible elections addition" });
    }
  }
);

// @route   DELETE /api/users/:id/eligible-elections
// @desc    Remove user from eligible voters for elections
// @access  Private (Admin only)
router.delete(
  "/:id/eligible-elections",
  auth,
  adminAuth,
  [
    body("electionIds").isArray().withMessage("Election IDs must be an array"),
    body("electionIds.*").isMongoId().withMessage("Invalid election ID"),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { electionIds } = req.body;

      // Remove user from eligible voters for each election
      for (const electionId of electionIds) {
        await Election.findByIdAndUpdate(electionId, {
          $pull: { eligibleVoters: req.params.id },
        });
      }

      res.json({
        message: "User removed from eligible voters for elections successfully",
        electionsRemoved: electionIds.length,
      });
    } catch (error) {
      console.error("Remove eligible elections error:", error);
      res
        .status(500)
        .json({ message: "Server error during eligible elections removal" });
    }
  }
);

// @route   GET /api/users/stats/overview
// @desc    Get user statistics overview
// @access  Private (Admin only)
router.get("/stats/overview", auth, adminAuth, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalVoters = await User.countDocuments({ role: "voter" });
    const totalAdmins = await User.countDocuments({ role: "admin" });
    const verifiedUsers = await User.countDocuments({ isVerified: true });
    const usersWithVotes = await User.countDocuments({ hasVoted: true });

    const recentUsers = await User.find()
      .select("name email role createdAt")
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      totalUsers,
      totalVoters,
      totalAdmins,
      verifiedUsers,
      usersWithVotes,
      verificationRate:
        totalUsers > 0 ? ((verifiedUsers / totalUsers) * 100).toFixed(2) : 0,
      votingRate:
        totalVoters > 0 ? ((usersWithVotes / totalVoters) * 100).toFixed(2) : 0,
      recentUsers,
    });
  } catch (error) {
    console.error("Get user stats error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
