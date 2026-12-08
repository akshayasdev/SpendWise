
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Session = require("../models/Session");

const protect = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        message: "Not authorized. Please login first.",
      });
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check user
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User not found.",
      });
    }

    // Check token version
    const currentTokenVersion = user.tokenVersion || 0;
    const tokenVersion = decoded.tokenVersion ?? 0;

    if (tokenVersion !== currentTokenVersion) {
      return res.status(401).json({
        message: "Your session has expired. Please login again.",
      });
    }

    // Check session ID
    if (!decoded.jti) {
      return res.status(401).json({
        message: "Invalid session. Please login again.",
      });
    }

    // Find an active, non-expired session
    const session = await Session.findOne({
      user: user._id,
      tokenId: decoded.jti,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(401).json({
        message: "Session expired or revoked. Please login again.",
      });
    }

    // Update last active time
    await Session.updateOne(
      { _id: session._id },
      { $set: { lastActiveAt: new Date() } }
    );

    req.user = user;
    req.session = session;

    next();
  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(401).json({
      message: "Invalid or expired token. Please login again.",
    });
  }
};

module.exports = { protect };
