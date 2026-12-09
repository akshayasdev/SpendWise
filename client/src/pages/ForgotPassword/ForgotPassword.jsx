
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react";
import API from "../../services/api";
import "./ForgotPassword.css";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post(
        "/password-reset/forgot-password",
        {
          email: email.trim().toLowerCase(),
        }
      );

      setSuccess(
        response.data.message ||
          "If an eligible account exists, a password reset link will be sent."
      );

      setEmail("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to process your request. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="forgot-password-container">
      <div className="forgot-password-card">

        <div className="forgot-password-icon">
          {success ? (
            <CheckCircle size={30} />
          ) : (
            <Mail size={30} />
          )}
        </div>

        <h1 className="forgot-password-logo">SpendWise</h1>

        <p className="forgot-password-tagline">
          Track Smart. Spend Better.
        </p>

        <h2>Forgot Password?</h2>

        <p className="forgot-password-description">
          Enter the email address associated with your
          SpendWise account. We'll send you instructions
          to reset your password.
        </p>

        {error && (
          <div className="forgot-password-error">
            {error}
          </div>
        )}

        {success && (
          <div className="forgot-password-success">
            {success}
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit}>
            <div className="forgot-password-form-group">
              <label htmlFor="forgotEmail">
                Email Address
              </label>

              <input
                id="forgotEmail"
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="forgot-password-button"
              disabled={loading}
            >
              {loading
                ? "Sending..."
                : "Send Reset Link"}
            </button>
          </form>
        )}

        <div className="forgot-password-footer">
          <Link to="/login">
            <ArrowLeft size={17} />
            Back to Login
          </Link>
        </div>

      </div>
    </div>
  );
}

export default ForgotPassword;
