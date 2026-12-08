
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  Calendar,
  ShieldCheck,
  Wallet,
  Globe,
  LockKeyhole,
  Pencil,
  Save,
  X,
  Camera,
  Trash2,
  KeyRound,
  Smartphone,
  Monitor,
  RefreshCw,
  LogOut,
} from "lucide-react";
import API from "../../services/api";
import "./Profile.css";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editMode, setEditMode] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageError, setImageError] = useState(false);
  const [removeImage, setRemoveImage] = useState(false);

  const [formData, setFormData] = useState({ name: "" });

  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [logoutLoading, setLogoutLoading] = useState(false);

  // Active sessions
  const [activeSessions, setActiveSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState("");
  const [revokingSessionId, setRevokingSessionId] = useState("");

  // Fetch profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const token = localStorage.getItem("spendwiseToken");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await API.get("/auth/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const profileData = response.data.user || response.data;

        setUser(profileData);
        setFormData({ name: profileData.name || "" });

        localStorage.setItem(
          "spendwiseUser",
          JSON.stringify(profileData)
        );
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("spendwiseToken");
          localStorage.removeItem("spendwiseUser");
          navigate("/login", { replace: true });
          return;
        }

        const storedUser = localStorage.getItem("spendwiseUser");

        if (storedUser) {
          try {
            const profileData = JSON.parse(storedUser);
            setUser(profileData);
            setFormData({ name: profileData.name || "" });
          } catch {
            setError("Unable to read your saved profile.");
          }
        } else {
          setError(
            err.response?.data?.message ||
              "Unable to load your profile."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [navigate]);

  // Fetch active sessions
  const fetchActiveSessions = useCallback(async () => {
    const token = localStorage.getItem("spendwiseToken");

    if (!token) {
      setSessionsLoading(false);
      return;
    }

    try {
      setSessionsLoading(true);
      setSessionsError("");

      const response = await API.get("/auth/sessions", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setActiveSessions(response.data.sessions || []);
    } catch (err) {
      setSessionsError(
        err.response?.data?.message ||
          "Unable to load active sessions."
      );
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  // Load active sessions when Profile opens
  useEffect(() => {
    fetchActiveSessions();
  }, [fetchActiveSessions]);

  // Logout from an individual device
  const handleRevokeSession = async (sessionId) => {
    const confirmed = window.confirm(
      "Are you sure you want to log out this device?"
    );

    if (!confirmed) return;

    try {
      setRevokingSessionId(sessionId);
      setSessionsError("");

      const token = localStorage.getItem("spendwiseToken");

      await API.delete(`/auth/sessions/${sessionId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setActiveSessions((previous) =>
        previous.filter((session) => session._id !== sessionId)
      );

      setSuccess("Device logged out successfully.");
    } catch (err) {
      setSessionsError(
        err.response?.data?.message ||
          "Unable to log out this device."
      );
    } finally {
      setRevokingSessionId("");
    }
  };

  // Format session date and time
  const formatSessionDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Logout from all SpendWise sessions
  const handleLogoutAllDevices = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to log out from all devices?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      setLogoutLoading(true);

      const token = localStorage.getItem("spendwiseToken");

      if (!token) {
        localStorage.removeItem("spendwiseUser");
        navigate("/login", { replace: true });
        return;
      }

      await API.post(
        "/auth/logout-all-devices",
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      localStorage.removeItem("spendwiseToken");
      localStorage.removeItem("spendwiseUser");

      navigate("/login", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to log out from all devices. Please try again."
      );
    } finally {
      setLogoutLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return "U";

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const isGoogleUser =
    user?.provider === "google" || user?.googleLinked;

  const isGoogleOnlyUser = user?.provider === "google";

  // Edit profile
  const handleEdit = () => {
    setFormData({ name: user.name || "" });
    setSelectedImage(null);
    setImagePreview("");
    setImageError(false);
    setRemoveImage(false);
    setError("");
    setSuccess("");
    setEditMode(true);
  };

  // Cancel profile editing
  const handleCancel = () => {
    setFormData({ name: user.name || "" });
    setSelectedImage(null);
    setImagePreview("");
    setImageError(false);
    setRemoveImage(false);
    setError("");
    setEditMode(false);
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Profile picture validation
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Please select a JPG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Image size must be less than 2 MB.");
      e.target.value = "";
      return;
    }

    setError("");
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
    setImageError(false);
  };

  // Remove profile picture
  const handleRemoveImage = () => {
    const confirmed = window.confirm(
      "Are you sure you want to remove your profile picture?"
    );

    if (!confirmed) return;

    setSelectedImage(null);
    setImagePreview("");
    setRemoveImage(true);
    setImageError(false);
    setError("");

    const fileInput = document.getElementById("profileImage");

    if (fileInput) {
      fileInput.value = "";
    }
  };

  // Save profile changes
  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.name.trim()) {
      setError("Full name cannot be empty.");
      return;
    }

    if (formData.name.trim().length > 60) {
      setError("Name cannot exceed 60 characters.");
      return;
    }

    try {
      setSaving(true);

      const token = localStorage.getItem("spendwiseToken");
      const data = new FormData();

      data.append("name", formData.name.trim());

      if (selectedImage) {
        data.append("profilePicture", selectedImage);
      } else if (removeImage) {
        data.append("removeProfilePicture", "true");
      }

      const response = await API.put("/auth/profile", data, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const updatedUser = response.data.user;

      setUser(updatedUser);
      setFormData({ name: updatedUser.name || "" });
      setSelectedImage(null);
      setImagePreview("");
      setImageError(false);
      setRemoveImage(false);

      localStorage.setItem(
        "spendwiseUser",
        JSON.stringify(updatedUser)
      );

      setEditMode(false);
      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Change password input handler
  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    });

    setPasswordError("");
    setPasswordSuccess("");
  };

  // Submit password change
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    setPasswordError("");
    setPasswordSuccess("");

    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = passwordData;

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError(
        "New password must contain at least 6 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from your current password."
      );
      return;
    }

    try {
      setPasswordSaving(true);

      const token = localStorage.getItem("spendwiseToken");

      const response = await API.put(
        "/auth/change-password",
        { currentPassword, newPassword },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setPasswordSuccess(
        response.data.message || "Password changed successfully!"
      );

      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (err) {
      setPasswordError(
        err.response?.data?.message ||
          "Unable to change password. Please try again."
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  // Clean up image preview
  useEffect(() => {
    return () => {
      if (imagePreview) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  if (loading) {
    return (
      <div className="profile-container">
        <p className="profile-loading">Loading your profile...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="profile-container">
        <p className="profile-error">
          {error || "Profile information is unavailable."}
        </p>
      </div>
    );
  }

  const displayedImage =
    imagePreview ||
    (!removeImage && !imageError ? user.profilePicture : "");

  const getImageUrl = (image) => {
    if (!image) return "";

    return image.startsWith("/uploads/")
      ? `http://localhost:5000${image}`
      : image;
  };

  return (
    <div className="profile-container">
      <div className="profile-header">
        <h1>My Profile</h1>
        <p>
          View and manage your SpendWise account information.
        </p>
      </div>

      {success && <p className="profile-success">{success}</p>}
      {error && <p className="profile-error">{error}</p>}

      <section className="profile-card">
        <div className="profile-banner" />

        <div className="profile-main">
          <div className="profile-avatar">
            {displayedImage ? (
              <img
                src={getImageUrl(displayedImage)}
                alt="Profile"
                className="profile-avatar-image"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
              />
            ) : (
              getInitials(user.name)
            )}
          </div>

          <div className="profile-user-heading">
            <h2>{user.name || "SpendWise User"}</h2>
            <p>{user.email || "Email not available"}</p>

            <span className="profile-account-badge">
              {isGoogleUser ? "Google Account" : "Email Account"}
            </span>
          </div>

          {!editMode && (
            <button
              type="button"
              className="profile-edit-button"
              onClick={handleEdit}
            >
              <Pencil size={16} />
              Edit Profile
            </button>
          )}
        </div>

        {editMode ? (
          <form className="profile-edit-form" onSubmit={handleSave}>
            <h3>Edit Personal Information</h3>

            {/* Profile Picture Upload and Removal */}
            <div className="profile-picture-upload">
              <div className="profile-upload-preview">
                {imagePreview ||
                (!removeImage && user.profilePicture && !imageError) ? (
                  <img
                    src={getImageUrl(
                      imagePreview || user.profilePicture
                    )}
                    alt="Profile Preview"
                    onError={() => setImageError(true)}
                  />
                ) : (
                  getInitials(formData.name)
                )}
              </div>

              <div className="profile-picture-actions">
                <label
                  htmlFor="profileImage"
                  className="profile-upload-button"
                >
                  <Camera size={17} />
                  Choose Image
                </label>

                <input
                  id="profileImage"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  hidden
                />

                {(imagePreview || user.profilePicture) &&
                  !removeImage && (
                    <button
                      type="button"
                      className="profile-remove-picture-button"
                      onClick={handleRemoveImage}
                    >
                      <Trash2 size={16} />
                      Remove Photo
                    </button>
                  )}

                {removeImage && (
                  <small className="profile-picture-removed">
                    Photo will be removed when you save changes.
                  </small>
                )}

                <small>
                  JPG, PNG or WEBP. Maximum 2 MB.
                </small>
              </div>
            </div>

            <div className="profile-edit-group">
              <label htmlFor="profileName">Full Name</label>
              <input
                id="profileName"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                maxLength={60}
                required
              />
            </div>

            <div className="profile-edit-group">
              <label>Email Address</label>
              <input
                type="email"
                value={user.email || ""}
                readOnly
                disabled
              />
              <small>Email address cannot be changed here.</small>
            </div>

            <div className="profile-edit-actions">
              <button
                type="submit"
                className="profile-save-button"
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Saving..." : "Save Changes"}
              </button>

              <button
                type="button"
                className="profile-cancel-button"
                onClick={handleCancel}
                disabled={saving}
              >
                <X size={16} />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="profile-divider" />

            <div className="profile-details">
              <h3>Personal Information</h3>

              <div className="profile-detail-row">
                <div className="profile-detail-icon">
                  <User size={20} />
                </div>
                <div>
                  <span>Full Name</span>
                  <strong>{user.name || "Not available"}</strong>
                </div>
              </div>

              <div className="profile-detail-row">
                <div className="profile-detail-icon">
                  <Mail size={20} />
                </div>
                <div>
                  <span>Email Address</span>
                  <strong>{user.email || "Not available"}</strong>
                </div>
              </div>

              <div className="profile-detail-row">
                <div className="profile-detail-icon">
                  <Calendar size={20} />
                </div>
                <div>
                  <span>Account Created</span>
                  <strong>{formatDate(user.createdAt)}</strong>
                </div>
              </div>
            </div>

            <div className="profile-divider" />

            <div className="profile-details">
              <h3>Login Information</h3>

              <div className="profile-detail-row">
                <div className="profile-detail-icon">
                  {isGoogleUser ? (
                    <Globe size={20} />
                  ) : (
                    <LockKeyhole size={20} />
                  )}
                </div>
                <div>
                  <span>Authentication Method</span>
                  <strong>
                    {isGoogleUser
                      ? "Google Sign-In"
                      : "Email & Password"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="profile-security">
              <div className="profile-security-icon">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h3>Account Security</h3>
                <p>
                  {isGoogleOnlyUser
                    ? "Your account uses Google authentication to sign in to SpendWise."
                    : "Your account is protected with password authentication."}
                </p>
              </div>
            </div>

            {/* Logout from all devices */}
            <div className="profile-divider" />

            <div className="profile-password-section">
              <div className="profile-password-heading">
                <div className="profile-detail-icon">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h3>Logout from All Devices</h3>
                  <p>
                    Sign out of your SpendWise account on every device.
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="profile-save-button"
                onClick={handleLogoutAllDevices}
                disabled={logoutLoading}
              >
                <LockKeyhole size={16} />
                {logoutLoading
                  ? "Logging out..."
                  : "Logout from All Devices"}
              </button>
            </div>

            {/* Active Sessions */}
            <div className="profile-divider" />

            <div className="profile-password-section">
              <div className="profile-password-heading">
                <div className="profile-detail-icon">
                  <Monitor size={20} />
                </div>

                <div>
                  <h3>Active Sessions</h3>
                  <p>
                    View devices currently signed in to your SpendWise account.
                  </p>
                </div>

                <button
                  type="button"
                  className="profile-refresh-button"
                  onClick={fetchActiveSessions}
                  disabled={sessionsLoading}
                  title="Refresh sessions"
                >
                  <RefreshCw
                    size={17}
                    className={sessionsLoading ? "profile-spinning" : ""}
                  />
                </button>
              </div>

              <p className="profile-session-count">
                Showing{" "}
                <strong>{Math.min(activeSessions.length, 3)}</strong> of{" "}
                <strong>{activeSessions.length}</strong> active devices
              </p>

              {sessionsLoading ? (
                <p className="profile-loading">
                  Loading active sessions...
                </p>
              ) : sessionsError ? (
                <p className="profile-error">{sessionsError}</p>
              ) : activeSessions.length === 0 ? (
                <p className="profile-activity-empty">
                  No active sessions found.
                </p>
              ) : (
                <div className="profile-sessions-list">
                  {[...activeSessions]
                    .sort(
                      (a, b) =>
                        Number(Boolean(b.isCurrent)) -
                          Number(Boolean(a.isCurrent)) ||
                        new Date(b.lastActiveAt || b.createdAt) -
                          new Date(a.lastActiveAt || a.createdAt)
                    )
                    .slice(0, 3)
                    .map((session) => (
                      <div
                        className="profile-session-item"
                        key={session._id}
                      >
                        <div className="profile-detail-icon">
                          <Smartphone size={20} />
                        </div>

                        <div className="profile-session-info">
                          <div className="profile-session-title">
                            <strong>
                              {session.device || "Unknown device"}
                            </strong>

                            {session.isCurrent && (
                              <span className="profile-current-badge">
                                This device
                              </span>
                            )}
                          </div>

                          <span>
                            Browser: {session.browser || "Unknown browser"}
                          </span>

                          <small>
                            IP address: {session.ipAddress || "Unknown"}
                          </small>

                          <small>
                            Last active:{" "}
                            {formatSessionDate(session.lastActiveAt)}
                          </small>

                          <small>
                            Signed in:{" "}
                            {formatSessionDate(session.createdAt)}
                          </small>
                        </div>

                        {!session.isCurrent && (
                          <button
                            type="button"
                            className="profile-session-logout"
                            onClick={() =>
                              handleRevokeSession(session._id)
                            }
                            disabled={revokingSessionId === session._id}
                          >
                            <LogOut size={15} />
                            {revokingSessionId === session._id
                              ? "Logging out..."
                              : "Logout"}
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Change Password */}
            {!isGoogleOnlyUser && (
              <>
                <div className="profile-divider" />

                <div className="profile-password-section">
                  <div className="profile-password-heading">
                    <div className="profile-detail-icon">
                      <KeyRound size={20} />
                    </div>
                    <div>
                      <h3>Change Password</h3>
                      <p>
                        Update your password to keep your account secure.
                      </p>
                    </div>
                  </div>

                  {passwordSuccess && (
                    <p className="profile-success">{passwordSuccess}</p>
                  )}

                  {passwordError && (
                    <p className="profile-error">{passwordError}</p>
                  )}

                  <form
                    className="profile-password-form"
                    onSubmit={handlePasswordSubmit}
                  >
                    <div className="profile-edit-group">
                      <label htmlFor="currentPassword">
                        Current Password
                      </label>
                      <input
                        id="currentPassword"
                        type="password"
                        name="currentPassword"
                        value={passwordData.currentPassword}
                        onChange={handlePasswordChange}
                        placeholder="Enter current password"
                        autoComplete="current-password"
                        required
                      />
                    </div>

                    <div className="profile-edit-group">
                      <label htmlFor="newPassword">New Password</label>
                      <input
                        id="newPassword"
                        type="password"
                        name="newPassword"
                        value={passwordData.newPassword}
                        onChange={handlePasswordChange}
                        placeholder="Enter new password"
                        minLength={6}
                        autoComplete="new-password"
                        required
                      />
                    </div>

                    <div className="profile-edit-group">
                      <label htmlFor="confirmPassword">
                        Confirm New Password
                      </label>
                      <input
                        id="confirmPassword"
                        type="password"
                        name="confirmPassword"
                        value={passwordData.confirmPassword}
                        onChange={handlePasswordChange}
                        placeholder="Confirm new password"
                        minLength={6}
                        autoComplete="new-password"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="profile-save-button"
                      disabled={passwordSaving}
                    >
                      <LockKeyhole size={16} />
                      {passwordSaving
                        ? "Updating Password..."
                        : "Update Password"}
                    </button>
                  </form>
                </div>
              </>
            )}
          </>
        )}
      </section>

      <div className="profile-brand-note">
        <Wallet size={18} />
        <span>SpendWise – Track Smart. Spend Better.</span>
      </div>
    </div>
  );
}

export default Profile;
