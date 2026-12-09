
const Notification = require("../models/Notification");

const checkBudgetAlert = async (budget, totalSpent) => {
  try {
    if (!budget || !budget.amount || budget.amount <= 0) {
      return null;
    }

    const percentageUsed = (totalSpent / budget.amount) * 100;

    let alertLevel = null;
    let title = "";
    let message = "";
    let type = "";

    // Determine the current budget alert level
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

    // Remove all outdated alerts except the current level
    if (alertLevel) {
      await Notification.deleteMany({
        user: budget.user,
        budget: budget._id,
        alertLevel: {
          $in: alertLevels.filter(
            (level) => level !== alertLevel
          ),
        },
      });

      // Check whether this alert already exists
      const existingNotification = await Notification.findOne({
        user: budget.user,
        budget: budget._id,
        alertLevel,
      });

      if (existingNotification) {
        // Update the existing alert
        // Reset read status only if the alert content changes
        const contentChanged =
          existingNotification.title !== title ||
          existingNotification.message !== message;

        existingNotification.title = title;
        existingNotification.message = message;
        existingNotification.type = type;
        existingNotification.category = budget.category;

        if (contentChanged) {
          existingNotification.isRead = false;
        }

        await existingNotification.save();

        return existingNotification;
      }

      // Create a new unread notification
      const notification = await Notification.create({
        user: budget.user,
        budget: budget._id,
        alertLevel,
        title,
        message,
        type,
        category: budget.category,
        isRead: false,
      });

      return notification;
    }

    // Spending is below 80%: remove all budget alerts
    await Notification.deleteMany({
      user: budget.user,
      budget: budget._id,
      alertLevel: {
        $in: alertLevels,
      },
    });

    return null;
  } catch (error) {
    console.error("Budget alert error:", error.message);
    throw error;
  }
};

module.exports = checkBudgetAlert;
