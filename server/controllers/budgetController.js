
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");
const checkBudgetAlert = require("../utils/budgetAlert");

// ===================================
// REFRESH ALERT FOR A BUDGET
// ===================================
const refreshBudgetAlertForBudget = async (budget) => {
  const result = await Transaction.aggregate([
    {
      $match: {
        user: budget.user,
        type: "expense",
        category: budget.category,
        date: {
          $gte: new Date(budget.year, budget.month - 1, 1),
          $lt: new Date(budget.year, budget.month, 1),
        },
      },
    },
    {
      $group: {
        _id: null,
        totalSpent: { $sum: "$amount" },
      },
    },
  ]);

  const totalSpent =
    result.length > 0 ? result[0].totalSpent : 0;

  await checkBudgetAlert(budget, totalSpent);
};

// ===================================
// CREATE MONTHLY BUDGET
// ===================================
const createBudget = async (req, res) => {
  try {
    const { category, amount, month, year } = req.body;

    if (
      !category ||
      typeof category !== "string" ||
      amount === undefined ||
      month === undefined ||
      year === undefined
    ) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        message: "Budget amount must be greater than zero",
      });
    }

    const numericMonth = Number(month);
    const numericYear = Number(year);

    if (
      !Number.isInteger(numericMonth) ||
      numericMonth < 1 ||
      numericMonth > 12
    ) {
      return res.status(400).json({
        message: "Month must be between 1 and 12",
      });
    }

    if (!Number.isInteger(numericYear) || numericYear < 2000) {
      return res.status(400).json({
        message: "Please provide a valid year",
      });
    }

    const cleanCategory = category.trim();

    if (!cleanCategory) {
      return res.status(400).json({
        message: "Category cannot be empty",
      });
    }

    const existingBudget = await Budget.findOne({
      user: req.user._id,
      category: cleanCategory,
      month: numericMonth,
      year: numericYear,
    });

    if (existingBudget) {
      return res.status(409).json({
        message: "Budget already exists for this category and month",
      });
    }

    const budget = await Budget.create({
      user: req.user._id,
      category: cleanCategory,
      amount: Number(amount),
      month: numericMonth,
      year: numericYear,
    });

    // Check existing expenses and generate an alert if needed
    await refreshBudgetAlertForBudget(budget);

    return res.status(201).json({
      message: "Budget created successfully",
      budget,
    });
  } catch (error) {
    console.error("Create budget error:", error.message);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Budget already exists for this category and month",
      });
    }

    return res.status(500).json({
      message: "Server error while creating budget",
    });
  }
};

// ===================================
// GET ALL USER BUDGETS
// ===================================
const getBudgets = async (req, res) => {
  try {
    const budgets = await Budget.find({
      user: req.user._id,
    }).sort({
      year: -1,
      month: -1,
      category: 1,
    });

    return res.status(200).json({
      message: "Budgets fetched successfully",
      totalBudgets: budgets.length,
      budgets,
    });
  } catch (error) {
    console.error("Get budgets error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching budgets",
    });
  }
};

// ===================================
// GET BUDGET SPENDING SUMMARY
// ===================================
const getBudgetSummary = async (req, res) => {
  try {
    const budgets = await Budget.find({
      user: req.user._id,
    }).sort({
      year: -1,
      month: -1,
      category: 1,
    });

    const budgetSummary = await Promise.all(
      budgets.map(async (budget) => {
        const result = await Transaction.aggregate([
          {
            $match: {
              user: req.user._id,
              type: "expense",
              category: budget.category,
              date: {
                $gte: new Date(budget.year, budget.month - 1, 1),
                $lt: new Date(budget.year, budget.month, 1),
              },
            },
          },
          {
            $group: {
              _id: null,
              totalSpent: { $sum: "$amount" },
            },
          },
        ]);

        const spent =
          result.length > 0 ? result[0].totalSpent : 0;

        const remaining = budget.amount - spent;
        const percentageUsed = (spent / budget.amount) * 100;

        return {
          _id: budget._id,
          category: budget.category,
          month: budget.month,
          year: budget.year,
          budgetAmount: budget.amount,
          spent,
          remaining,
          percentageUsed: Number(percentageUsed.toFixed(2)),
          status:
            spent > budget.amount
              ? "Exceeded"
              : spent === budget.amount
                ? "Fully Used"
                : "Within Budget",
        };
      })
    );

    return res.status(200).json({
      message: "Budget summary fetched successfully",
      totalBudgets: budgetSummary.length,
      budgets: budgetSummary,
    });
  } catch (error) {
    console.error("Budget summary error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching budget summary",
    });
  }
};

// ===================================
// UPDATE BUDGET
// ===================================
const updateBudget = async (req, res) => {
  try {
    const { amount } = req.body;

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        message: "Budget amount must be greater than zero",
      });
    }

    const budget = await Budget.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id,
      },
      {
        amount: Number(amount),
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!budget) {
      return res.status(404).json({
        message: "Budget not found",
      });
    }

    // Recalculate alerts using the updated budget amount
    await refreshBudgetAlertForBudget(budget);

    return res.status(200).json({
      message: "Budget updated successfully",
      budget,
    });
  } catch (error) {
    console.error("Update budget error:", error.message);

    return res.status(500).json({
      message: "Server error while updating budget",
    });
  }
};

// ===================================
// DELETE BUDGET
// ===================================
const deleteBudget = async (req, res) => {
  try {
    const budget = await Budget.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!budget) {
      return res.status(404).json({
        message: "Budget not found",
      });
    }

    // Delete notifications associated with this budget
    await Notification.deleteMany({
      user: req.user._id,
      budget: budget._id,
    });

    return res.status(200).json({
      message: "Budget deleted successfully",
    });
  } catch (error) {
    console.error("Delete budget error:", error.message);

    return res.status(500).json({
      message: "Server error while deleting budget",
    });
  }
};

// ===================================
// EXPORT FUNCTIONS
// ===================================
module.exports = {
  createBudget,
  getBudgets,
  getBudgetSummary,
  updateBudget,
  deleteBudget,
};
