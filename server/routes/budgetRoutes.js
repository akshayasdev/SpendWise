const express = require("express");
const router = express.Router();

const {
  createBudget,
  getBudgets,
  getBudgetSummary,
  updateBudget,
  deleteBudget,
} = require("../controllers/budgetController");

const { protect } = require("../middleware/authMiddleware");

// Create budget
router.post("/", protect, createBudget);

// Get all budgets
router.get("/", protect, getBudgets);

// Get budget spending summary
router.get("/summary", protect, getBudgetSummary);

// Update budget
router.put("/:id", protect, updateBudget);

// Delete budget
router.delete("/:id", protect, deleteBudget);

module.exports = router;