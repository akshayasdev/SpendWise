
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const LoginOTP = require("../models/LoginOTP");
const LoginActivity = require("../models/LoginActivity");
const Session = require("../models/Session");
const transporter = require("../config/mailer");

// ===================================
// RECORD LOGIN ACTIVITY
// ===================================

const recordLoginActivity = async (req, user) => {
  try {
    await LoginActivity.create({
      user: user._id,
      loginMethod: "otp",
      ipAddress: req.ip || req.socket?.remoteAddress || "Unknown",
      userAgent: req.get("user-agent") || "Unknown",
      loginAt: new Date(),
    });
  } catch (error) {
    console.error(
      "OTP login activity recording error:",
      error.message
    );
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
// CREATE USER SESSION
// ===================================

const createUserSession = async (req, user) => {
  const tokenId = crypto.randomUUID();

  const expiresAt = new Date(
    Date.now() + 7 * 24 * 60 * 60 * 1000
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
// GENERATE AND SEND OTP
// ===================================

const requestLoginOTP = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        message: "Please enter your email address.",
      });
    }

    const user = await User.findOne({ email });

    // Use the same response whether the account exists or not.
    if (!user) {
      return res.status(200).json({
        message:
          "If an account exists, an OTP will be sent to your email.",
      });
    }

    const existingOTP = await LoginOTP.findOne({ email });

    // Allow a resend only after 30 seconds.
    if (
      existingOTP &&
      existingOTP.expiresAt > new Date() &&
      Date.now() - existingOTP.lastSentAt.getTime() < 30000
    ) {
      return res.status(429).json({
        message:
          "Please wait 30 seconds before requesting another OTP.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    await LoginOTP.findOneAndDelete({ email });

    await LoginOTP.create({
      email,
      otpHash,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      lastSentAt: new Date(),
      attempts: 0,
    });

    try {
      await transporter.sendMail({
        from: `"SpendWise" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Your SpendWise Login OTP",
        html: `
          <div style="font-family: Arial; padding: 20px;">
            <h2>SpendWise Login Verification</h2>
            <p>Your one-time password is:</p>
            <h1 style="letter-spacing: 8px;">${otp}</h1>
            <p>This OTP expires in 5 minutes.</p>
            <p>Please do not share this code with anyone.</p>
          </div>
        `,
      });
    } catch (emailError) {
      await LoginOTP.findOneAndDelete({ email });
      throw emailError;
    }

    return res.status(200).json({
      message:
        "If an account exists, an OTP will be sent to your email.",
    });
  } catch (error) {
    console.error("Request login OTP error:", error.message);

    return res.status(500).json({
      message: "Unable to send OTP. Please try again later.",
    });
  }
};

// ===================================
// VERIFY OTP AND LOG IN
// ===================================

const verifyLoginOTP = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = req.body.otp?.trim();

    if (!email || !otp) {
      return res.status(400).json({
        message: "Email and OTP are required.",
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        message: "Please enter a valid six-digit OTP.",
      });
    }

    const loginOTP = await LoginOTP.findOne({ email });

    if (!loginOTP || loginOTP.expiresAt <= new Date()) {
      return res.status(400).json({
        message:
          "OTP is invalid or expired. Please request a new OTP.",
      });
    }

    if (loginOTP.attempts >= 5) {
      await LoginOTP.findByIdAndDelete(loginOTP._id);

      return res.status(429).json({
        message:
          "Too many incorrect attempts. Please request a new OTP.",
      });
    }

    const isValid = await bcrypt.compare(
      otp,
      loginOTP.otpHash
    );

    if (!isValid) {
      loginOTP.attempts += 1;

      if (loginOTP.attempts >= 5) {
        await loginOTP.deleteOne();

        return res.status(429).json({
          message:
            "Too many incorrect attempts. Please request a new OTP.",
        });
      }

      await loginOTP.save();

      return res.status(400).json({
        message: `Incorrect OTP. ${
          5 - loginOTP.attempts
        } attempts remaining.`,
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      await loginOTP.deleteOne();

      return res.status(400).json({
        message: "Account not found. Please register first.",
      });
    }

    // Delete OTP so it cannot be reused.
    await loginOTP.deleteOne();

    // Record successful OTP login.
    await recordLoginActivity(req, user);

    // Create active session and generate JWT.
    const token = await createUserSession(req, user);

    return res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
        provider: user.provider,
        googleLinked: Boolean(user.googleId),
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Verify login OTP error:", error.message);

    return res.status(500).json({
      message: "Unable to verify OTP. Please try again.",
    });
  }
};

// ===================================
// EXPORT CONTROLLERS
// ===================================

module.exports = {
  requestLoginOTP,
  verifyLoginOTP,
};
