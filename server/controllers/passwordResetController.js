
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const transporter = require("../config/mailer");

// ===================================
// REQUEST PASSWORD RESET
// ===================================

const forgotPassword = async (req, res) => {
  try {
    const email = req.body.email?.toLowerCase().trim();

    if (!email) {
      return res.status(400).json({
        message: "Please enter your email address",
      });
    }

    const user = await User.findOne({ email }).select("+password");

    // Use the same response whether the account exists or not.
    if (!user || !user.password) {
      return res.status(200).json({
        message:
          "If an eligible account exists, a password reset link will be sent.",
      });
    }

    // Generate a secure random token.
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Store only the hashed token.
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // Token expires in 15 minutes.
    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    const resetURL = `http://localhost:5173/reset-password/${resetToken}`;

    await transporter.sendMail({
      from: `"SpendWise" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: "SpendWise Password Reset",
      html: `
        <div style="font-family: Arial; max-width: 550px; margin: auto; padding: 25px;">
          <h2 style="color: #172B4D;">SpendWise Password Reset</h2>

          <p>Hello ${user.name},</p>

          <p>We received a request to reset your SpendWise password.</p>

          <a href="${resetURL}"
             style="display: inline-block; padding: 12px 22px;
             background: #16856B; color: white;
             text-decoration: none; border-radius: 6px;">
             Reset My Password
          </a>

          <p>This link expires in 15 minutes.</p>

          <p>If you did not request this, please ignore this email.</p>

          <p>Team SpendWise</p>
        </div>
      `,
    });

    return res.status(200).json({
      message:
        "If an eligible account exists, a password reset link will be sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error.message);

    return res.status(500).json({
      message: "Unable to process your request. Please try again.",
    });
  }
};

// ===================================
// RESET PASSWORD
// ===================================

const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({
        message: "Please provide the reset token and new password",
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters",
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select("+resetPasswordToken +resetPasswordExpires +password");

    if (!user) {
      return res.status(400).json({
        message: "Password reset link is invalid or has expired",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);

    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    return res.status(200).json({
      message: "Password has been reset successfully. Please log in.",
    });
  } catch (error) {
    console.error("Reset password error:", error.message);

    return res.status(500).json({
      message: "Unable to reset password. Please try again.",
    });
  }
};

module.exports = {
  forgotPassword,
  resetPassword,
};

