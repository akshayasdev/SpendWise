
const LoginActivity = require("../models/LoginActivity");

// ===================================
// GET USER LOGIN ACTIVITY
// ===================================

const getLoginActivity = async (req, res) => {
  try {
    const activities = await LoginActivity.find({
      user: req.user._id,
    })
      .sort({ loginAt: -1 })
      .limit(20)
      .select("loginMethod ipAddress userAgent loginAt");

    return res.status(200).json({
      message: "Login activity fetched successfully",
      totalActivities: activities.length,
      activities,
    });
  } catch (error) {
    console.error("Login activity error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch login activity",
    });
  }
};

module.exports = {
  getLoginActivity,
};
