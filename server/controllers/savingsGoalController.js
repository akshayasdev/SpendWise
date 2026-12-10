
const mongoose = require("mongoose");
const SavingsGoal = require("../models/SavingsGoal");

// Convert amounts to two decimal places
const roundAmount = (amount) =>
  Math.round((Number(amount) + Number.EPSILON) * 100) / 100;

// Recalculate saved amount and goal status
const recalculateGoal = (goal) => {
  goal.savedAmount = roundAmount(
    goal.contributions.reduce(
      (total, contribution) => total + contribution.amount,
      0
    )
  );

  goal.status =
    goal.savedAmount >= goal.targetAmount ? "completed" : "active";
};

// Validate goal ownership and ID
const findUserGoal = async (goalId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(goalId)) {
    return null;
  }

  return SavingsGoal.findOne({
    _id: goalId,
    user: userId,
  });
};

// ===================================
// CREATE SAVINGS GOAL
// POST /api/savings-goals
// ===================================

const createSavingsGoal = async (req, res) => {
  try {
    const {
      name,
      description,
      targetAmount,
      deadline,
      category,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Goal name is required.",
      });
    }

    const target = Number(targetAmount);

    if (
      !Number.isFinite(target) ||
      target <= 0
    ) {
      return res.status(400).json({
        message: "Target amount must be greater than zero.",
      });
    }

    let parsedDeadline = null;

    if (deadline) {
      parsedDeadline = new Date(deadline);

      if (Number.isNaN(parsedDeadline.getTime())) {
        return res.status(400).json({
          message: "Please provide a valid deadline.",
        });
      }
    }

    const goal = await SavingsGoal.create({
      user: req.user._id,
      name: name.trim(),
      description: description || "",
      targetAmount: roundAmount(target),
      savedAmount: 0,
      deadline: parsedDeadline,
      category: category || "General",
      contributions: [],
      status: "active",
    });

    return res.status(201).json({
      message: "Savings goal created successfully.",
      goal,
    });
  } catch (error) {
    console.error("Create savings goal error:", error);

    return res.status(500).json({
      message: "Unable to create savings goal.",
    });
  }
};

// ===================================
// GET ALL SAVINGS GOALS
// GET /api/savings-goals
// ===================================

const getSavingsGoals = async (req, res) => {
  try {
    const goals = await SavingsGoal.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    const totalTarget = goals.reduce(
      (total, goal) => total + goal.targetAmount,
      0
    );

    const totalSaved = goals.reduce(
      (total, goal) => total + goal.savedAmount,
      0
    );

    return res.status(200).json({
      message: "Savings goals retrieved successfully.",
      summary: {
        totalGoals: goals.length,
        activeGoals: goals.filter(
          (goal) => goal.status === "active"
        ).length,
        completedGoals: goals.filter(
          (goal) => goal.status === "completed"
        ).length,
        totalTarget: roundAmount(totalTarget),
        totalSaved: roundAmount(totalSaved),
      },
      goals,
    });
  } catch (error) {
    console.error("Get savings goals error:", error);

    return res.status(500).json({
      message: "Unable to retrieve savings goals.",
    });
  }
};

// ===================================
// GET SINGLE SAVINGS GOAL
// GET /api/savings-goals/:id
// ===================================

const getSavingsGoalById = async (req, res) => {
  try {
    const goal = await findUserGoal(
      req.params.id,
      req.user._id
    );

    if (!goal) {
      return res.status(404).json({
        message: "Savings goal not found.",
      });
    }

    return res.status(200).json({
      message: "Savings goal retrieved successfully.",
      goal,
    });
  } catch (error) {
    console.error("Get savings goal error:", error);

    return res.status(500).json({
      message: "Unable to retrieve savings goal.",
    });
  }
};

// ===================================
// UPDATE SAVINGS GOAL
// PUT /api/savings-goals/:id
// ===================================

const updateSavingsGoal = async (req, res) => {
  try {
    const goal = await findUserGoal(
      req.params.id,
      req.user._id
    );

    if (!goal) {
      return res.status(404).json({
        message: "Savings goal not found.",
      });
    }

    const {
      name,
      description,
      targetAmount,
      deadline,
      category,
    } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          message: "Goal name cannot be empty.",
        });
      }

      goal.name = name.trim();
    }

    if (description !== undefined) {
      goal.description = description;
    }

    if (category !== undefined) {
      goal.category = category;
    }

    if (targetAmount !== undefined) {
      const target = Number(targetAmount);

      if (!Number.isFinite(target) || target <= 0) {
        return res.status(400).json({
          message: "Target amount must be greater than zero.",
        });
      }

      const roundedTarget = roundAmount(target);

      if (roundedTarget < goal.savedAmount) {
        return res.status(400).json({
          message:
            "Target amount cannot be lower than the amount already saved.",
        });
      }

      goal.targetAmount = roundedTarget;
    }

    if (deadline !== undefined) {
      if (deadline === null || deadline === "") {
        goal.deadline = null;
      } else {
        const parsedDeadline = new Date(deadline);

        if (Number.isNaN(parsedDeadline.getTime())) {
          return res.status(400).json({
            message: "Please provide a valid deadline.",
          });
        }

        goal.deadline = parsedDeadline;
      }
    }

    recalculateGoal(goal);

    await goal.save();

    return res.status(200).json({
      message: "Savings goal updated successfully.",
      goal,
    });
  } catch (error) {
    console.error("Update savings goal error:", error);

    return res.status(500).json({
      message: "Unable to update savings goal.",
    });
  }
};

// ===================================
// DELETE SAVINGS GOAL
// DELETE /api/savings-goals/:id
// ===================================

const deleteSavingsGoal = async (req, res) => {
  try {
    const goal = await findUserGoal(
      req.params.id,
      req.user._id
    );

    if (!goal) {
      return res.status(404).json({
        message: "Savings goal not found.",
      });
    }

    await goal.deleteOne();

    return res.status(200).json({
      message: "Savings goal deleted successfully.",
    });
  } catch (error) {
    console.error("Delete savings goal error:", error);

    return res.status(500).json({
      message: "Unable to delete savings goal.",
    });
  }
};

// ===================================
// ADD CONTRIBUTION
// POST /api/savings-goals/:id/contributions
// ===================================

const addContribution = async (req, res) => {
  try {
    const goal = await findUserGoal(
      req.params.id,
      req.user._id
    );

    if (!goal) {
      return res.status(404).json({
        message: "Savings goal not found.",
      });
    }

    const amount = Number(req.body.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({
        message: "Contribution amount must be greater than zero.",
      });
    }

    const contributionAmount = roundAmount(amount);
    const remainingAmount = roundAmount(
      goal.targetAmount - goal.savedAmount
    );

    if (goal.status === "completed" || remainingAmount <= 0) {
      return res.status(400).json({
        message: "This savings goal is already completed.",
      });
    }

    if (contributionAmount > remainingAmount) {
      return res.status(400).json({
        message: `You can contribute a maximum of ₹${remainingAmount.toFixed(2)}.`,
        remainingAmount,
      });
    }

    const contributionDate = req.body.date
      ? new Date(req.body.date)
      : new Date();

    if (Number.isNaN(contributionDate.getTime())) {
      return res.status(400).json({
        message: "Please provide a valid contribution date.",
      });
    }

    goal.contributions.push({
      amount: contributionAmount,
      note: req.body.note || "",
      date: contributionDate,
    });

    recalculateGoal(goal);

    await goal.save();

    return res.status(201).json({
      message:
        goal.status === "completed"
          ? "Congratulations! You reached your savings goal."
          : "Contribution added successfully.",
      goal,
      remainingAmount: roundAmount(
        goal.targetAmount - goal.savedAmount
      ),
    });
  } catch (error) {
    console.error("Add contribution error:", error);

    return res.status(500).json({
      message: "Unable to add contribution.",
    });
  }
};

// ===================================
// DELETE CONTRIBUTION
// DELETE /api/savings-goals/:id/contributions/:contributionId
// ===================================

const deleteContribution = async (req, res) => {
  try {
    const goal = await findUserGoal(
      req.params.id,
      req.user._id
    );

    if (!goal) {
      return res.status(404).json({
        message: "Savings goal not found.",
      });
    }

    const contribution = goal.contributions.id(
      req.params.contributionId
    );

    if (!contribution) {
      return res.status(404).json({
        message: "Contribution not found.",
      });
    }

    contribution.deleteOne();

    recalculateGoal(goal);

    await goal.save();

    return res.status(200).json({
      message: "Contribution removed successfully.",
      goal,
      remainingAmount: roundAmount(
        goal.targetAmount - goal.savedAmount
      ),
    });
  } catch (error) {
    console.error("Delete contribution error:", error);

    return res.status(500).json({
      message: "Unable to remove contribution.",
    });
  }
};

module.exports = {
  createSavingsGoal,
  getSavingsGoals,
  getSavingsGoalById,
  updateSavingsGoal,
  deleteSavingsGoal,
  addContribution,
  deleteContribution,
};
