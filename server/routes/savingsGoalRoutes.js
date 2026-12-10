
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createSavingsGoal,
  getSavingsGoals,
  getSavingsGoalById,
  updateSavingsGoal,
  deleteSavingsGoal,
  addContribution,
  deleteContribution,
} = require("../controllers/savingsGoalController");

// Require authentication for every Savings Goals endpoint
router.use(protect);

// Create and retrieve goals
router.post("/", createSavingsGoal);
router.get("/", getSavingsGoals);

// Retrieve, update, and delete an individual goal
router.get("/:id", getSavingsGoalById);
router.put("/:id", updateSavingsGoal);
router.delete("/:id", deleteSavingsGoal);

// Manage contributions
router.post("/:id/contributions", addContribution);
router.delete(
  "/:id/contributions/:contributionId",
  deleteContribution
);

module.exports = router;
