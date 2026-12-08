const express = require("express");
const router = express.Router();

const {
  exportTransactionsCSV,
} = require("../controllers/reportController");

const { protect } = require("../middleware/authMiddleware");

// Export transactions as CSV
router.get("/export", protect, exportTransactionsCSV);

module.exports = router;