
const express = require("express");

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

// Login activity controller
const { getLoginActivity } = require("../controllers/loginActivityController");

// Active sessions controller
const {
  getActiveSessions,
  revokeSession,
} = require("../controllers/sessionController");

// Middleware
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

// AUTHENTICATION ROUTES
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/google", googleLogin);

// PROFILE ROUTES
router.get("/profile", protect, getProfile);

router.put(
  "/profile",
  protect,
  upload.single("profilePicture"),
  updateProfile
);

router.put("/change-password", protect, changePassword);

// SECURITY ROUTES
router.post("/logout-all-devices", protect, logoutAllDevices);
router.get("/login-activity", protect, getLoginActivity);

// ACTIVE SESSIONS ROUTES
router.get("/sessions", protect, getActiveSessions);
router.delete("/sessions/:sessionId", protect, revokeSession);

module.exports = router;
