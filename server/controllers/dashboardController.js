
const Transaction = require("../models/Transaction");

// ===================================
// GET DASHBOARD SUMMARY
// ===================================
const getDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    // Get current month date range
    const now = new Date();

    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const startOfNextMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    // Calculate income and expenses
    const summary = await Transaction.aggregate([
      {
        $match: {
          user: userId,
        },
      },
      {
        $group: {
          _id: "$type",
          totalAmount: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]);

    let totalIncome = 0;
    let totalExpenses = 0;
    let totalTransactions = 0;

    summary.forEach((item) => {
      totalTransactions += item.count;

      if (item._id === "income") {
        totalIncome = item.totalAmount;
      }

      if (item._id === "expense") {
        totalExpenses = item.totalAmount;
      }
    });

    // Calculate current month summary
    const monthlySummary = await Transaction.aggregate([
      {
        $match: {
          user: userId,
          date: {
            $gte: startOfMonth,
            $lt: startOfNextMonth,
          },
        },
      },
      {
        $group: {
          _id: "$type",
          totalAmount: { $sum: "$amount" },
        },
      },
    ]);

    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    monthlySummary.forEach((item) => {
      if (item._id === "income") {
        monthlyIncome = item.totalAmount;
      }

      if (item._id === "expense") {
        monthlyExpenses = item.totalAmount;
      }
    });

    // Calculate balance
    const balance = totalIncome - totalExpenses;

    return res.status(200).json({
      message: "Dashboard data fetched successfully",

      summary: {
        totalIncome,
        totalExpenses,
        balance,
        totalTransactions,
      },

      monthlySummary: {
        monthlyIncome,
        monthlyExpenses,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching dashboard",
    });
  }
};

module.exports = { getDashboard };
