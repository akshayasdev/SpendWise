
const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const transporter = require("../config/mailer");

// ===================================
// REQUEST PASSWORD RESET
// ===================================

const forgotPassword = async (req, res) => {
  let user;

  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        message: "Please enter your email address.",
      });
    }

    // Find the account and retrieve password if it exists.
    // Google-only accounts may not have a password yet.
    user = await User.findOne({ email }).select("+password");

    console.log("Password reset user found:", !!user);
    console.log("User has password:", !!user?.password);
    console.log("Account provider:", user?.provider);

    // Return a generic response if the account does not exist.
    if (!user) {
      return res.status(200).json({
        message:
          "If an eligible account exists, a password reset link will be sent.",
      });
    }

    // Generate a secure reset token.
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Store only the hashed token in MongoDB.
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // Reset link expires after 15 minutes.
    user.resetPasswordExpires = new Date(
      Date.now() + 15 * 60 * 1000
    );

    await user.save();

    const frontendURL = (
      process.env.FRONTEND_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");

    const resetURL =
      `${frontendURL}/reset-password/${resetToken}`;

    // Send password reset email.
    const info = await transporter.sendMail({
      from: `"SpendWise" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: "SpendWise Password Reset",

      html: `
        <div style="font-family: Arial, sans-serif; max-width: 550px; margin: auto; padding: 25px;">

          <h2 style="color: #172B4D;">
            SpendWise Password Reset
          </h2>

          <p>Hello ${user.name || "User"},</p>

          <p>
            We received a request to create or reset your
            SpendWise password.
          </p>

          <p>
            Click the button below to set your password.
            This works for both Google accounts and
            email/password accounts.
          </p>

          <a
            href="${resetURL}"
            style="
              display: inline-block;
              padding: 12px 22px;
              background: #16856B;
              color: white;
              text-decoration: none;
              border-radius: 6px;
            "
          >
            Set My Password
          </a>

          <p>
            This link expires in 15 minutes.
          </p>

          <p>
            If you did not request this, please ignore this email.
          </p>

          <p>Team SpendWise</p>

        </div>
      `,
    });

    console.log(
      "Password reset email sent:",
      info.messageId
    );

    return res.status(200).json({
      message:
        "If an eligible account exists, a password reset link will be sent.",
    });

  } catch (error) {
    console.error("Forgot password error:", error.message);

    // Clear the reset token if email sending or processing fails.
    if (user) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;

      await user.save().catch((saveError) => {
        console.error(
          "Reset token cleanup error:",
          saveError.message
        );
      });
    }

    return res.status(500).json({
      message:
        "Unable to process your request. Please try again.",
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
        message:
          "Please provide the reset token and new password.",
      });
    }

    if (
      typeof newPassword !== "string" ||
      newPassword.length < 6
    ) {
      return res.status(400).json({
        message:
          "Password must contain at least 6 characters.",
      });
    }

    // Hash the received reset token.
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Find the account using the valid, unexpired reset token.
    // This also works when the account previously had no password.
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    }).select(
      "+resetPasswordToken +resetPasswordExpires +password"
    );

    if (!user) {
      return res.status(400).json({
        message:
          "Password reset link is invalid or has expired.",
      });
    }

    // Hash and save the new password.
    user.password = await bcrypt.hash(newPassword, 10);

    // Clear the reset token so it cannot be reused.
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    console.log(
      "Password successfully created/reset for:",
      user.email
    );

    return res.status(200).json({
      message:
        "Password has been set successfully. You can now log in using your email and password.",
    });

  } catch (error) {
    console.error("Reset password error:", error.message);

    return res.status(500).json({
      message:
        "Unable to reset password. Please try again.",
    });
  }
};

// ===================================
// EXPORT CONTROLLERS
// ===================================

module.exports = {
  forgotPassword,
  resetPassword,
};
