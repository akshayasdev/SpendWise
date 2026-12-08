const express = require("express");
const router = express.Router();

const {
  getExpenseInsights,
} = require("../controllers/insightsController");

const { protect } = require("../middleware/authMiddleware");

// Get smart expense insights
router.get("/", protect, getExpenseInsights);

module.exports = router;