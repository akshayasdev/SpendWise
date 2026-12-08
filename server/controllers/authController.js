
const User = require("../models/User");
const LoginActivity = require("../models/LoginActivity");
const Session = require("../models/Session");
const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID
);

const SESSION_DURATION_DAYS = 7;

// ===================================
// RECORD LOGIN ACTIVITY
// ===================================

const recordLoginActivity = async (req, user, loginMethod) => {
  try {
    await LoginActivity.create({
      user: user._id,
      loginMethod,
      ipAddress: req.ip || req.socket?.remoteAddress || "Unknown",
      userAgent: req.get("user-agent") || "Unknown",
      loginAt: new Date(),
    });
  } catch (error) {
    console.error("Login activity recording error:", error.message);
  }
};

// ===================================
// GET DEVICE AND BROWSER INFORMATION
// ===================================

const getDeviceInfo = (userAgent = "") => {
  let device = "Unknown device";
  let browser = "Unknown browser";

  if (/Windows/i.test(userAgent)) {
    device = "Windows";
  } else if (/Android/i.test(userAgent)) {
    device = "Android";
  } else if (/iPhone/i.test(userAgent)) {
    device = "iPhone";
  } else if (/iPad/i.test(userAgent)) {
    device = "iPad";
  } else if (/Macintosh|Mac OS/i.test(userAgent)) {
    device = "Mac";
  } else if (/Linux/i.test(userAgent)) {
    device = "Linux";
  }

  if (/Edg\//i.test(userAgent)) {
    browser = "Microsoft Edge";
  } else if (/OPR\//i.test(userAgent)) {
    browser = "Opera";
  } else if (/Chrome\//i.test(userAgent)) {
    browser = "Google Chrome";
  } else if (/Firefox\//i.test(userAgent)) {
    browser = "Mozilla Firefox";
  } else if (/Safari\//i.test(userAgent)) {
    browser = "Safari";
  }

  return { device, browser };
};

// ===================================
// CREATE USER SESSION AND JWT
// ===================================

const createUserSession = async (req, user) => {
  const tokenId = crypto.randomUUID();

  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000
  );

  const userAgent = req.get("user-agent") || "Unknown";
  const { device, browser } = getDeviceInfo(userAgent);

  await Session.create({
    user: user._id,
    tokenId,
    device,
    browser,
    ipAddress: req.ip || req.socket?.remoteAddress || "Unknown",
    createdAt: new Date(),
    lastActiveAt: new Date(),
    expiresAt,
  });

  const token = jwt.sign(
    {
      id: user._id,
      tokenVersion: user.tokenVersion || 0,
      jti: tokenId,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return token;
};

// ===================================
// FORMAT USER RESPONSE
// ===================================

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  profilePicture: user.profilePicture || "",
  provider: user.provider || "local",
  googleLinked: Boolean(user.googleId),
  createdAt: user.createdAt,
});

// ===================================
// USER REGISTRATION
// ===================================

const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Please enter all required fields",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "User already exists with this email",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      provider: "local",
    });

    const token = await createUserSession(req, user);

    return res.status(201).json({
      message: "Registration successful",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      message: "Server error during registration",
    });
  }
};

// ===================================
// USER LOGIN
// ===================================

const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please enter email and password",
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim(),
    }).select("+password");

    if (!user || !user.password) {
      return res.status(401).json({
        message:
          "Invalid email or password. Try Google login if this is a Google account.",
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    await recordLoginActivity(req, user, "password");

    const token = await createUserSession(req, user);

    return res.status(200).json({
      message: "Login successful",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      message: "Server error during login",
    });
  }
};

// ===================================
// GOOGLE LOGIN
// ===================================

const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Google credential is required",
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error("GOOGLE_CLIENT_ID is missing");

      return res.status(500).json({
        message: "Google authentication is not configured",
      });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.sub || !payload.email) {
      return res.status(401).json({
        message: "Invalid Google account information",
      });
    }

    if (payload.email_verified !== true) {
      return res.status(401).json({
        message: "Please use a verified Google email address",
      });
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase().trim();
    const name = payload.name || email.split("@")[0];
    const profilePicture = payload.picture || "";

    let user = await User.findOne({ googleId });

    if (!user) {
      user = await User.findOne({ email });

      if (user) {
        user.googleId = googleId;
        user.profilePicture = profilePicture;

        if (!user.name) {
          user.name = name;
        }

        await user.save();
      } else {
        user = await User.create({
          name,
          email,
          googleId,
          profilePicture,
          provider: "google",
        });
      }
    }

    await recordLoginActivity(req, user, "google");

    const token = await createUserSession(req, user);

    return res.status(200).json({
      message: "Google login successful",
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error("Google login error:", error.message);

    return res.status(401).json({
      message: "Google authentication failed. Please try again.",
    });
  }
};

// ===================================
// GET USER PROFILE
// ===================================

const getProfile = async (req, res) => {
  try {
    return res.status(200).json({
      message: "User profile fetched successfully",
      user: formatUser(req.user),
    });
  } catch (error) {
    console.error("Profile error:", error.message);

    return res.status(500).json({
      message: "Error fetching user profile",
    });
  }
};

// ===================================
// UPDATE PROFILE
// ===================================


const updateProfile = async (req, res) => {
  try {
    const { name, removeProfilePicture } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          message: "Name cannot be empty",
        });
      }

      if (name.trim().length > 60) {
        return res.status(400).json({
          message: "Name cannot exceed 60 characters",
        });
      }

      req.user.name = name.trim();
    }

    const oldProfilePicture = req.user.profilePicture || "";

    // A newly uploaded image takes priority
    if (req.file) {
      req.user.profilePicture = `/uploads/${req.file.filename}`;
    } else if (removeProfilePicture === "true") {
      req.user.profilePicture = "";
    }

    if (
      name === undefined &&
      !req.file &&
      removeProfilePicture !== "true"
    ) {
      return res.status(400).json({
        message: "Please provide profile details to update",
      });
    }

    const updatedUser = await req.user.save();

    // Delete the previous local image after saving successfully
    const shouldDeleteOldImage =
      oldProfilePicture.startsWith("/uploads/") &&
      oldProfilePicture !== updatedUser.profilePicture;

    if (shouldDeleteOldImage) {
      const filename = path.basename(oldProfilePicture);
      const oldImagePath = path.join(
        __dirname,
        "../uploads",
        filename
      );

      fs.unlink(oldImagePath, (error) => {
        if (error && error.code !== "ENOENT") {
          console.error("Old profile picture cleanup error:", error.message);
        }
      });
    }

    return res.status(200).json({
      message: "Profile updated successfully",
      user: formatUser(updatedUser),
    });
  } catch (error) {
    console.error("Update profile error:", error.message);

    return res.status(500).json({
      message: "Error updating profile",
    });
  }
};


// ===================================
// CHANGE PASSWORD
// ===================================

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Please enter your current and new password",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: "New password must contain at least 6 characters",
      });
    }

    const user = await User.findById(req.user._id).select("+password");

    if (!user || !user.password) {
      return res.status(400).json({
        message:
          "Password change is unavailable for this Google-only account",
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Current password is incorrect",
      });
    }

    const isSamePassword = await bcrypt.compare(
      newPassword,
      user.password
    );

    if (isSamePassword) {
      return res.status(400).json({
        message:
          "New password must be different from your current password",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Change password error:", error.message);

    return res.status(500).json({
      message: "Unable to change password. Please try again.",
    });
  }
};

// ===================================
// LOGOUT FROM ALL DEVICES
// ===================================

const logoutAllDevices = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $inc: { tokenVersion: 1 },
    });

    await Session.updateMany(
      {
        user: req.user._id,
        revokedAt: null,
      },
      {
        $set: { revokedAt: new Date() },
      }
    );

    return res.status(200).json({
      message:
        "You have been logged out from all devices successfully.",
    });
  } catch (error) {
    console.error("Logout all devices error:", error.message);

    return res.status(500).json({
      message:
        "Unable to log out from all devices. Please try again.",
    });
  }
};

// ===================================
// EXPORT CONTROLLERS
// ===================================

module.exports = {
  registerUser,
  loginUser,
  googleLogin,
  getProfile,
  updateProfile,
  changePassword,
  logoutAllDevices,
};
