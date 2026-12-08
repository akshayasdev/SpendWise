
const Session = require("../models/Session");

// GET ACTIVE SESSIONS
const getActiveSessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      user: req.user._id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .select("-tokenId -__v")
      .sort({ lastActiveAt: -1 });

    const formattedSessions = sessions.map((session) => ({
      ...session.toObject(),
      isCurrent:
        req.session &&
        session._id.toString() === req.session._id.toString(),
    }));

    return res.status(200).json({
      message: "Active sessions fetched successfully",
      totalSessions: formattedSessions.length,
      sessions: formattedSessions,
    });
  } catch (error) {
    console.error("Get active sessions error:", error.message);

    return res.status(500).json({
      message: "Unable to fetch active sessions",
    });
  }
};

// LOG OUT FROM ONE DEVICE
const revokeSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const session = await Session.findOne({
      _id: sessionId,
      user: req.user._id,
      revokedAt: null,
    });

    if (!session) {
      return res.status(404).json({
        message: "Active session not found",
      });
    }

    // Prevent logging out the current device through this route
    if (
      req.session &&
      session.tokenId === req.session.tokenId
    ) {
      return res.status(400).json({
        message: "Use the logout option to end your current session.",
      });
    }

    session.revokedAt = new Date();
    await session.save();

    return res.status(200).json({
      message: "Device logged out successfully",
    });
  } catch (error) {
    console.error("Revoke session error:", error.message);

    return res.status(500).json({
      message: "Unable to log out this device",
    });
  }
};

module.exports = {
  getActiveSessions,
  revokeSession,
};
