
const Transaction = require("../models/Transaction");

// ===================================
// GET SMART EXPENSE INSIGHTS
// ===================================
const getExpenseInsights = async (req, res) => {
  try {
    const now = new Date();

    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Previous month calculation
    const previousMonthDate = new Date(
      currentYear,
      now.getMonth() - 1,
      1
    );

    const previousMonth = previousMonthDate.getMonth() + 1;
    const previousYear = previousMonthDate.getFullYear();

    // Current month date range
    const currentStart = new Date(
      currentYear,
      currentMonth - 1,
      1
    );

    const currentEnd = new Date(
      currentYear,
      currentMonth,
      1
    );

    // Previous month date range
    const previousStart = new Date(
      previousYear,
      previousMonth - 1,
      1
    );

    const previousEnd = new Date(
      previousYear,
      previousMonth,
      1
    );

    // Fetch current month expenses
    const currentExpenses = await Transaction.find({
      user: req.user._id,
      type: "expense",
      date: {
        $gte: currentStart,
        $lt: currentEnd,
      },
    });

    // Fetch previous month expenses
    const previousExpenses = await Transaction.find({
      user: req.user._id,
      type: "expense",
      date: {
        $gte: previousStart,
        $lt: previousEnd,
      },
    });

    // Calculate current month total expenses
    const totalExpenses = currentExpenses.reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );

    // Calculate previous month total expenses
    const previousTotalExpenses = previousExpenses.reduce(
      (total, transaction) =>
        total + Number(transaction.amount || 0),
      0
    );

    // ===================================
    // CATEGORY-WISE SPENDING
    // Supports custom categories
    // ===================================

    const categorySpending = {};

    currentExpenses.forEach((transaction) => {
      const category = String(
        transaction.category || "Uncategorized"
      ).trim();

      if (!category) return;

      categorySpending[category] =
        (categorySpending[category] || 0) +
        Number(transaction.amount || 0);
    });

    const categories = Object.entries(
      categorySpending
    ).map(([category, amount]) => ({
      category,
      amount,
    }));

    // Sort categories by spending amount
    categories.sort((a, b) => b.amount - a.amount);

    // Highest spending category
    const highestSpendingCategory =
      categories.length > 0 ? categories[0] : null;

    // ===================================
    // MOST FREQUENT CATEGORY
    // ===================================

    const categoryFrequency = {};

    currentExpenses.forEach((transaction) => {
      const category = String(
        transaction.category || "Uncategorized"
      ).trim();

      if (!category) return;

      categoryFrequency[category] =
        (categoryFrequency[category] || 0) + 1;
    });

    const mostFrequentEntry = Object.entries(
      categoryFrequency
    ).sort((a, b) => b[1] - a[1])[0];

    const mostFrequentCategory = mostFrequentEntry
      ? {
          category: mostFrequentEntry[0],
          transactionCount: mostFrequentEntry[1],
        }
      : null;

    // ===================================
    // MONTHLY SPENDING COMPARISON
    // ===================================

    let spendingChangePercentage = 0;

    if (previousTotalExpenses > 0) {
      spendingChangePercentage =
        ((totalExpenses - previousTotalExpenses) /
          previousTotalExpenses) *
        100;
    } else if (totalExpenses > 0) {
      spendingChangePercentage = 100;
    }

    // ===================================
    // PERSONALIZED SAVING SUGGESTION
    // ===================================

    let savingSuggestion =
      "Keep tracking your expenses regularly to understand your spending habits.";

    if (highestSpendingCategory) {
      savingSuggestion =
        `Your highest spending category is ${highestSpendingCategory.category}. ` +
        "Review these expenses and look for opportunities to reduce unnecessary spending.";
    }

    if (spendingChangePercentage > 0) {
      savingSuggestion +=
        " Your spending has increased compared with the previous month. Try setting a monthly spending limit.";
    } else if (spendingChangePercentage < 0) {
      savingSuggestion +=
        " Your spending has decreased compared with the previous month. Keep up the good work!";
    }

    // ===================================
    // FINAL RESPONSE
    // ===================================

    return res.status(200).json({
      message: "Smart expense insights generated successfully",

      period: {
        month: currentMonth,
        year: currentYear,
      },

      totalExpenses: Number(totalExpenses.toFixed(2)),

      previousMonthExpenses: Number(
        previousTotalExpenses.toFixed(2)
      ),

      spendingChangePercentage: Number(
        spendingChangePercentage.toFixed(2)
      ),

      highestSpendingCategory,

      mostFrequentCategory,

      categorySpending: categories,

      savingSuggestion,
    });
  } catch (error) {
    console.error(
      "Expense insights error:",
      error.message
    );

    return res.status(500).json({
      message:
        "Server error while generating expense insights",
    });
  }
};

module.exports = {
  getExpenseInsights,
};
