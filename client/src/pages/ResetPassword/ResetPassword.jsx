
import React, { useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { LockKeyhole, Eye, EyeOff, CheckCircle } from "lucide-react";
import API from "../../services/api";
import "./ResetPassword.css";

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (newPassword.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post(
        `/password-reset/reset-password/${token}`,
        { newPassword }
      );

      setSuccess(true);

      // Redirect to login after a short delay
      setTimeout(() => {
        navigate("/login", {
          replace: true,
          state: {
            message: response.data.message ||
              "Password reset successfully. Please log in.",
          },
        });
      }, 2500);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reset-password-container">
      <div className="reset-password-card">
        <div className="reset-password-icon">
          {success ? (
            <CheckCircle size={30} />
          ) : (
            <LockKeyhole size={30} />
          )}
        </div>

        <h1>SpendWise</h1>
        <p className="reset-password-tagline">
          Track Smart. Spend Better.
        </p>

        {success ? (
          <div className="reset-password-success">
            <h2>Password Reset Successful!</h2>
            <p>
              Your password has been updated successfully.
              You will be redirected to the login page shortly.
            </p>
            <Link to="/login">Go to Login</Link>
          </div>
        ) : (
          <>
            <h2>Create New Password</h2>

            <p className="reset-password-description">
              Enter your new password below to secure your account.
            </p>

            {error && (
              <p className="reset-password-error">{error}</p>
            )}

            <form onSubmit={handleSubmit}>
              <div className="reset-password-group">
                <label htmlFor="newPassword">
                  New Password
                </label>

                <div className="reset-password-input-wrapper">
                  <input
                    id="newPassword"
                    type={showPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    minLength={6}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-visibility-button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <div className="reset-password-group">
                <label htmlFor="confirmPassword">
                  Confirm New Password
                </label>

                <div className="reset-password-input-wrapper">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    minLength={6}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-visibility-button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              <p className="reset-password-hint">
                Password must contain at least 6 characters.
              </p>

              <button
                type="submit"
                className="reset-password-button"
                disabled={loading}
              >
                {loading ? "Updating Password..." : "Reset Password"}
              </button>
            </form>
          </>
        )}

        <div className="reset-password-footer">
          <Link to="/login">Back to Login</Link>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
