
const Notification = require("../models/Notification");

const checkBudgetAlert = async (budget, totalSpent) => {
  try {
    const percentageUsed = (totalSpent / budget.amount) * 100;

    let alertLevel = null;
    let title = "";
    let message = "";
    let type = "";

    if (totalSpent > budget.amount) {
      alertLevel = "exceeded";
      title = "Budget Exceeded!";
      type = "budget_exceeded";
      message =
        `Your ${budget.category} expenses have exceeded your monthly budget. ` +
        `Budget: ₹${budget.amount}, Spent: ₹${totalSpent}.`;
    } else if (percentageUsed >= 100) {
      alertLevel = "100_percent";
      title = "Budget Fully Used!";
      type = "budget_reached";
      message =
        `You have used 100% of your ${budget.category} budget of ₹${budget.amount}.`;
    } else if (percentageUsed >= 80) {
      alertLevel = "80_percent";
      title = "Budget Warning!";
      type = "budget_warning";
      message =
        `You have used ${percentageUsed.toFixed(2)}% of your ${budget.category} budget.`;
    }

    const alertLevels = [
      "80_percent",
      "100_percent",
      "exceeded",
    ];

    // Remove alerts that are no longer applicable
    if (alertLevel) {
      const currentIndex = alertLevels.indexOf(alertLevel);

      const outdatedLevels = alertLevels.slice(0, currentIndex);

      if (outdatedLevels.length > 0) {
        await Notification.deleteMany({
          user: budget.user,
          budget: budget._id,
          alertLevel: { $in: outdatedLevels },
        });
      }

      // Create or update the current alert
      const notification = await Notification.findOneAndUpdate(
        {
          user: budget.user,
          budget: budget._id,
          alertLevel,
        },
        {
          $set: {
            title,
            message,
            type,
            category: budget.category,
          },
        },
        {
          upsert: true,
          new: true,
          setDefaultsOnInsert: true,
        }
      );

      return notification;
    }

    // Spending is below 80%, so remove all budget alerts
    await Notification.deleteMany({
      user: budget.user,
      budget: budget._id,
      alertLevel: { $in: alertLevels },
    });

    return null;
  } catch (error) {
    console.error("Budget alert error:", error.message);
    throw error;
  }
};

module.exports = checkBudgetAlert;
