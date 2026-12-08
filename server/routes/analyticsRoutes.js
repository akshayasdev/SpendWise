
const express = require("express");
const router = express.Router();

const {
  getCategoryAnalytics,
  getMonthlyAnalytics,
} = require("../controllers/analyticsController");

const { protect } = require("../middleware/authMiddleware");

// Category-wise expense analytics
router.get(
  "/categories",
  protect,
  getCategoryAnalytics
);

// Monthly income and expense analytics
router.get(
  "/monthly",
  protect,
  getMonthlyAnalytics
);

module.exports = router;
