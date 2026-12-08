
const Transaction = require("../models/Transaction");

// ===================================
// CATEGORY-WISE EXPENSE ANALYTICS
// ===================================
const getCategoryAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;

    // Group expenses by category
    const categoryData = await Transaction.aggregate([
      {
        $match: {
          user: userId,
          type: "expense",
        },
      },
      {
        $group: {
          _id: "$category",
          totalAmount: {
            $sum: "$amount",
          },
          totalTransactions: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          totalAmount: -1,
        },
      },
    ]);

    // Calculate total expenses
    const totalExpenses = categoryData.reduce(
      (total, item) => total + item.totalAmount,
      0
    );

    // Calculate category percentages
    const categories = categoryData.map((item) => ({
      category: item._id,
      totalAmount: item.totalAmount,
      totalTransactions: item.totalTransactions,
      percentage:
        totalExpenses > 0
          ? Number(
              ((item.totalAmount / totalExpenses) * 100).toFixed(2)
            )
          : 0,
    }));

    return res.status(200).json({
      message: "Category analytics fetched successfully",
      totalExpenses,
      categories,
    });
  } catch (error) {
    console.error("Category analytics error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching category analytics",
    });
  }
};

// ===================================
// MONTHLY INCOME AND EXPENSE ANALYTICS
// ===================================
const getMonthlyAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;

    // Group transactions by year, month and type
    const monthlyData = await Transaction.aggregate([
      {
        $match: {
          user: userId,
        },
      },
      {
        $group: {
          _id: {
            year: {
              $year: "$date",
            },
            month: {
              $month: "$date",
            },
            type: "$type",
          },
          totalAmount: {
            $sum: "$amount",
          },
          totalTransactions: {
            $sum: 1,
          },
        },
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1,
        },
      },
    ]);

    // Organize monthly results
    const monthlySummary = {};

    monthlyData.forEach((item) => {
      const year = item._id.year;
      const month = item._id.month;

      const key = `${year}-${String(month).padStart(2, "0")}`;

      if (!monthlySummary[key]) {
        monthlySummary[key] = {
          year,
          month,
          income: 0,
          expenses: 0,
          totalTransactions: 0,
        };
      }

      if (item._id.type === "income") {
        monthlySummary[key].income = item.totalAmount;
      }

      if (item._id.type === "expense") {
        monthlySummary[key].expenses = item.totalAmount;
      }

      monthlySummary[key].totalTransactions +=
        item.totalTransactions;
    });

    // Calculate monthly balance
    const result = Object.values(monthlySummary).map((item) => ({
      ...item,
      balance: item.income - item.expenses,
    }));

    return res.status(200).json({
      message: "Monthly analytics fetched successfully",
      monthlyData: result,
    });
  } catch (error) {
    console.error("Monthly analytics error:", error.message);

    return res.status(500).json({
      message: "Server error while fetching monthly analytics",
    });
  }
};

// ===================================
// EXPORT ALL ANALYTICS FUNCTIONS
// ===================================
module.exports = {
  getCategoryAnalytics,
  getMonthlyAnalytics,
};
