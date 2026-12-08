
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const router = express.Router();

// Authentication controllers
const {
  registerUser,
  loginUser,
  googleLogin,
  getProfile,
  updateProfile,
  changePassword,
  logoutAllDevices,
} = require("../controllers/authController");

// OTP controllers
const {
  requestLoginOTP,
  verifyLoginOTP,
} = require("../controllers/loginOTPController");

// Login activity controller
const {
  getLoginActivity,
} = require("../controllers/loginActivityController");

// Active sessions controller
const {
  getActiveSessions,
  revokeSession,
} = require("../controllers/sessionController");

// Middleware
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

// ===================================
// OTP RATE LIMITS
// ===================================

const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many OTP requests. Please try again after 15 minutes.",
  },
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many verification requests. Please try again later.",
  },
});

// ===================================
// AUTHENTICATION ROUTES
// ===================================

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/google", googleLogin);

// ===================================
// EMAIL OTP ROUTES
// ===================================

router.post("/otp/request", otpRequestLimiter, requestLoginOTP);
router.post("/otp/verify", otpVerifyLimiter, verifyLoginOTP);

// ===================================
// PROFILE ROUTES
// ===================================

router.get("/profile", protect, getProfile);

router.put(
  "/profile",
  protect,
  upload.single("profilePicture"),
  updateProfile
);

router.put("/change-password", protect, changePassword);

// ===================================
// SECURITY ROUTES
// ===================================

router.post("/logout-all-devices", protect, logoutAllDevices);

router.get("/login-activity", protect, getLoginActivity);

// ===================================
// ACTIVE SESSIONS ROUTES
// ===================================

router.get("/sessions", protect, getActiveSessions);

router.delete("/sessions/:sessionId", protect, revokeSession);

// ===================================
// EXPORT ROUTER
// ===================================

module.exports = router;
