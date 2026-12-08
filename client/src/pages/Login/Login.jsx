
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import API from "../../services/api";
import "./Login.css";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [method, setMethod] = useState("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(
    location.state?.message || ""
  );

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  const saveLoginAndNavigate = (data) => {
    localStorage.setItem("spendwiseToken", data.token);
    localStorage.setItem("spendwiseUser", JSON.stringify(data.user));
    navigate("/dashboard");
  };

  const switchMethod = (newMethod) => {
    setMethod(newMethod);
    setOtp("");
    setOtpSent(false);
    setCountdown(0);
    setError("");
    setSuccess("");
  };

  // Password Login
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      setLoading(true);

      const response = await API.post("/auth/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      saveLoginAndNavigate(response.data);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  // Request OTP
  const handleRequestOTP = async () => {
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/auth/otp/request", {
        email: email.trim().toLowerCase(),
      });

      setOtpSent(true);
      setOtp("");
      setCountdown(30);

      setSuccess(response.data.message);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Unable to send OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid six-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/auth/otp/verify", {
        email: email.trim().toLowerCase(),
        otp,
      });

      saveLoginAndNavigate(response.data);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "OTP verification failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Google Login
  const handleGoogleSuccess = async (credentialResponse) => {
    setError("");

    try {
      setGoogleLoading(true);

      const response = await API.post("/auth/google", {
        credential: credentialResponse.credential,
      });

      saveLoginAndNavigate(response.data);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Google login failed. Please try again."
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-logo">SpendWise</h1>
        <p className="login-tagline">Track Smart. Spend Better.</p>

        <h2>Welcome Back!</h2>
        <p className="login-description">
          Choose your preferred login method.
        </p>

        <div className="login-tabs">
          <button
            type="button"
            className={method === "password" ? "login-tab active" : "login-tab"}
            onClick={() => switchMethod("password")}
          >
            Password Login
          </button>

          <button
            type="button"
            className={method === "otp" ? "login-tab active" : "login-tab"}
            onClick={() => switchMethod("otp")}
          >
            OTP Login
          </button>
        </div>

        {success && <p className="form-success">{success}</p>}
        {error && <p className="form-error">{error}</p>}

        {method === "password" ? (
          <form onSubmit={handlePasswordLogin}>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="forgot-password-link">
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>

            <button
              type="submit"
              className="login-button"
              disabled={loading || googleLoading}
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>
        ) : (
          <div>
            <form onSubmit={handleVerifyOTP}>
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setOtpSent(false);
                    setOtp("");
                    setCountdown(0);
                    setError("");
                    setSuccess("");
                  }}
                  disabled={otpSent}
                  required
                />
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  className="login-button"
                  onClick={handleRequestOTP}
                  disabled={loading || googleLoading}
                >
                  {loading ? "Sending OTP..." : "Send OTP"}
                </button>
              ) : (
                <>
                  <div className="form-group">
                    <label>Enter 6-Digit OTP</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter OTP received in email"
                      value={otp}
                      onChange={(e) =>
                        setOtp(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="login-button"
                    disabled={loading || googleLoading}
                  >
                    {loading ? "Verifying..." : "Verify OTP & Login"}
                  </button>

                  <button
                    type="button"
                    className="otp-resend-button"
                    onClick={handleRequestOTP}
                    disabled={loading || countdown > 0}
                  >
                    {countdown > 0
                      ? `Resend OTP in ${countdown}s`
                      : "Resend OTP"}
                  </button>

                  <button
                    type="button"
                    className="otp-resend-button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp("");
                      setCountdown(0);
                      setError("");
                      setSuccess("");
                    }}
                  >
                    Change Email
                  </button>
                </>
              )}
            </form>
          </div>
        )}

        <div className="login-divider">
          <span>OR</span>
        </div>

        <div className="google-login-container">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() =>
              setError("Google sign-in was unsuccessful. Please try again.")
            }
            theme="outline"
            size="large"
            shape="rectangular"
            text="continue_with"
            width="320"
          />
        </div>

        {googleLoading && (
          <p className="google-loading">
            Signing in with Google...
          </p>
        )}

        <p className="register-link">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
