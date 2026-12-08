
const mongoose = require("mongoose");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const checkBudgetAlert = require("../utils/budgetAlert");

// ===================================
// REFRESH BUDGET ALERT
// ===================================
const refreshBudgetAlert = async (
  userId,
  category,
  transactionDate
) => {
  const date = new Date(transactionDate);

  if (Number.isNaN(date.getTime())) {
    return;
  }

  const month = date.getMonth() + 1;
  const year = date.getFullYear();

  // Find matching monthly budget
  const budget = await Budget.findOne({
    user: userId,
    category: category.trim(),
    month,
    year,
  });

  if (!budget) {
    return;
  }

  // Calculate total expenses in this category
  const result = await Transaction.aggregate([
    {
      $match: {
        user: userId,
        type: "expense",
        category: budget.category,
        date: {
          $gte: new Date(year, month - 1, 1),
          $lt: new Date(year, month, 1),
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
// ADD NEW TRANSACTION
// ===================================
const addTransaction = async (req, res) => {
  try {
    const {
      type,
      amount,
      category,
      description,
      paymentMethod,
      date,
    } = req.body;

    if (
      !type ||
      amount === undefined ||
      amount === null ||
      !category ||
      !paymentMethod
    ) {
      return res.status(400).json({
        message: "Please provide all required fields",
      });
    }

    if (!["income", "expense"].includes(type)) {
      return res.status(400).json({
        message: "Invalid transaction type",
      });
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        message: "Please enter a valid amount",
      });
    }

    const validMethods = [
      "UPI",
      "Cash",
      "Card",
      "Bank Transfer",
    ];

    if (!validMethods.includes(paymentMethod)) {
      return res.status(400).json({
        message: "Invalid payment method",
      });
    }

    const transaction = await Transaction.create({
      user: req.user._id,
      type,
      amount: Number(amount),
      category,
      description,
      paymentMethod,
      date: date || Date.now(),
    });

    // Generate budget alert for expenses
    if (transaction.type === "expense") {
      await refreshBudgetAlert(
        req.user._id,
        transaction.category,
        transaction.date
      );
    }

    return res.status(201).json({
      message: "Transaction added successfully",
      transaction,
    });
  } catch (error) {
    console.error("Add transaction error:", error.message);

    return res.status(500).json({
      message: "Server error while adding transaction",
    });
  }
};

// ===================================
// GET ALL USER TRANSACTIONS
// ===================================
const getTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({
      user: req.user._id,
    }).sort({ date: -1 });

    return res.status(200).json({
      message: "Transactions fetched successfully",
      totalTransactions: transactions.length,
      transactions,
    });
  } catch (error) {
    console.error("Get transactions error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching transactions",
    });
  }
};

// ===================================
// UPDATE TRANSACTION
// ===================================
const updateTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid transaction ID",
      });
    }

    const {
      type,
      amount,
      category,
      description,
      paymentMethod,
      date,
    } = req.body;

    const updates = {};

    if (type !== undefined) {
      if (!["income", "expense"].includes(type)) {
        return res.status(400).json({
          message: "Invalid transaction type",
        });
      }
      updates.type = type;
    }

    if (amount !== undefined) {
      if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
        return res.status(400).json({
          message: "Please enter a valid amount",
        });
      }
      updates.amount = Number(amount);
    }

    if (category !== undefined) {
      if (!category.trim()) {
        return res.status(400).json({
          message: "Category cannot be empty",
        });
      }
      updates.category = category.trim();
    }

    if (description !== undefined) {
      updates.description = description;
    }

    if (paymentMethod !== undefined) {
      const validMethods = [
        "UPI",
        "Cash",
        "Card",
        "Bank Transfer",
      ];

      if (!validMethods.includes(paymentMethod)) {
        return res.status(400).json({
          message: "Invalid payment method",
        });
      }

      updates.paymentMethod = paymentMethod;
    }

    if (date !== undefined) {
      updates.date = date;
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        message: "Please provide at least one field to update",
      });
    }

    // Get previous transaction before updating
    const previousTransaction = await Transaction.findOne({
      _id: id,
      user: req.user._id,
    });

    if (!previousTransaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    // Update transaction
    const transaction = await Transaction.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id,
      },
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    // Refresh old category budget alert
    if (previousTransaction.type === "expense") {
      await refreshBudgetAlert(
        req.user._id,
        previousTransaction.category,
        previousTransaction.date
      );
    }

    // Refresh updated category budget alert
    if (transaction.type === "expense") {
      await refreshBudgetAlert(
        req.user._id,
        transaction.category,
        transaction.date
      );
    }

    return res.status(200).json({
      message: "Transaction updated successfully",
      transaction,
    });
  } catch (error) {
    console.error("Update transaction error:", error.message);

    return res.status(500).json({
      message: "Server error while updating transaction",
    });
  }
};

// ===================================
// DELETE TRANSACTION
// ===================================
const deleteTransaction = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid transaction ID",
      });
    }

    // Delete only the logged-in user's transaction
    const transaction = await Transaction.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    // Refresh budget alert after deleting an expense
    if (transaction.type === "expense") {
      await refreshBudgetAlert(
        req.user._id,
        transaction.category,
        transaction.date
      );
    }

    return res.status(200).json({
      message: "Transaction deleted successfully",
    });
  } catch (error) {
    console.error("Delete transaction error:", error.message);

    return res.status(500).json({
      message: "Server error while deleting transaction",
    });
  }
};

// ===================================
// EXPORT ALL FUNCTIONS
// ===================================
module.exports = {
  addTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction,
};
