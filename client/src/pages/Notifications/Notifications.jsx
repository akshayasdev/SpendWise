
import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  BellRing,
  CheckCheck,
  Check,
  RefreshCw,
  Wallet,
  AlertTriangle,
  Info,
  CircleCheck,
  X,
} from "lucide-react";

import API from "../../services/api";
import "./Notifications.css";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [popupNotification, setPopupNotification] = useState(null);

  const knownNotificationIds = useRef(null);
  const audioContextRef = useRef(null);
  const popupTimerRef = useRef(null);

  // ===================================
  // API CONFIGURATION
  // ===================================

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem(
        "spendwiseToken"
      )}`,
    },
  });

  // ===================================
  // UNLOCK AUDIO AUTOMATICALLY
  // ===================================

  useEffect(() => {
    const unlockAudio = async () => {
      try {
        const AudioContextClass =
          window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return;

        if (!audioContextRef.current) {
          audioContextRef.current = new AudioContextClass();
        }

        if (audioContextRef.current.state === "suspended") {
          await audioContextRef.current.resume();
        }

        if (audioContextRef.current.state === "running") {
          window.removeEventListener("pointerdown", unlockAudio);
          window.removeEventListener("keydown", unlockAudio);
        }
      } catch (err) {
        console.error("Audio unlock error:", err);
      }
    };

    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);

      if (popupTimerRef.current) {
        window.clearTimeout(popupTimerRef.current);
      }

      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
    };
  }, []);

  // ===================================
  // PLAY NOTIFICATION SOUND
  // ===================================

  const playNotificationSound = () => {
    try {
      const audioContext = audioContextRef.current;

      if (!audioContext || audioContext.state !== "running") {
        return;
      }

      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      const now = audioContext.currentTime;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, now);
      oscillator.frequency.setValueAtTime(660, now + 0.15);

      gainNode.gain.setValueAtTime(0.001, now);
      gainNode.gain.exponentialRampToValueAtTime(
        0.18,
        now + 0.03
      );
      gainNode.gain.setValueAtTime(0.18, now + 0.15);
      gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        now + 0.35
      );

      oscillator.start(now);
      oscillator.stop(now + 0.36);
    } catch (err) {
      console.error("Notification sound error:", err);
    }
  };

  // ===================================
  // SHOW IN-APP POPUP
  // ===================================

  const showPopup = (notification) => {
    setPopupNotification(notification);

    if (popupTimerRef.current) {
      window.clearTimeout(popupTimerRef.current);
    }

    popupTimerRef.current = window.setTimeout(() => {
      setPopupNotification(null);
      popupTimerRef.current = null;
    }, 6000);
  };

  const closePopup = () => {
    setPopupNotification(null);

    if (popupTimerRef.current) {
      window.clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }
  };

  // ===================================
  // SHOW DESKTOP NOTIFICATION
  // ===================================

  const showDesktopNotification = (notification) => {
    if (
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      return;
    }

    try {
      const desktopNotification = new window.Notification(
        notification.title || "TallyTeal Alert",
        {
          body:
            notification.message ||
            notification.description ||
            "You have a new notification.",
          icon: "/favicon.svg",
          tag: notification._id,
        }
      );

      desktopNotification.onclick = () => {
        window.focus();
        desktopNotification.close();
      };
    } catch (err) {
      console.error("Desktop notification error:", err);
    }
  };

  // ===================================
  // FETCH NOTIFICATIONS
  // ===================================

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get(
        "/notifications",
        getConfig()
      );

      const list = response.data.notifications || [];

      setNotifications(list);
      setUnreadCount(response.data.unreadCount || 0);

      // Treat existing notifications as already seen.
      // They should not trigger a sound on page opening.
      knownNotificationIds.current = new Set(
        list.map((item) => item._id)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load notifications."
      );
    } finally {
      setLoading(false);
    }
  };

  // ===================================
  // INITIAL LOAD
  // ===================================

  useEffect(() => {
    fetchNotifications();
  }, []);

  // ===================================
  // AUTOMATIC NOTIFICATION CHECK
  // ===================================

  useEffect(() => {
    let isMounted = true;

    const pollNotifications = async () => {
      try {
        const response = await API.get(
          "/notifications",
          getConfig()
        );

        if (!isMounted) return;

        const list = response.data.notifications || [];

        const previousIds = knownNotificationIds.current;

        // First successful poll establishes the baseline.
        // Existing notifications will not produce alerts.
        if (previousIds === null) {
          knownNotificationIds.current = new Set(
            list.map((item) => item._id)
          );

          setNotifications(list);
          setUnreadCount(response.data.unreadCount || 0);
          return;
        }

        // Find newly created unread notifications.
        const newUnreadNotifications = list.filter(
          (item) =>
            !previousIds.has(item._id) && !item.isRead
        );

        if (newUnreadNotifications.length > 0) {
          const latestNotification = newUnreadNotifications[0];

          // Show popup automatically.
          showPopup(latestNotification);

          // Play sound automatically when audio is available.
          playNotificationSound();

          // Show desktop notification if permission was already granted.
          showDesktopNotification(latestNotification);
        }

        // Update known notification IDs.
        knownNotificationIds.current = new Set(
          list.map((item) => item._id)
        );

        setNotifications(list);
        setUnreadCount(response.data.unreadCount || 0);
      } catch (err) {
        console.error(
          "Automatic notification check failed:",
          err
        );
      }
    };

    const intervalId = window.setInterval(
      pollNotifications,
      15000
    );

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  // ===================================
  // MARK ONE NOTIFICATION AS READ
  // ===================================

  const markAsRead = async (id) => {
    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      await API.put(
        `/notifications/${id}/read`,
        {},
        getConfig()
      );

      const selectedNotification = notifications.find(
        (item) => item._id === id
      );

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id
            ? { ...item, isRead: true }
            : item
        )
      );

      if (selectedNotification && !selectedNotification.isRead) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      setSuccess("Notification marked as read.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update notification."
      );
    } finally {
      setUpdating(false);
    }
  };

  // ===================================
  // MARK ALL AS READ
  // ===================================

  const markAllAsRead = async () => {
    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      await API.put(
        "/notifications/read-all",
        {},
        getConfig()
      );

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        }))
      );

      setUnreadCount(0);

      setSuccess("All notifications marked as read.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update notifications."
      );
    } finally {
      setUpdating(false);
    }
  };

  // ===================================
  // NOTIFICATION ICON
  // ===================================

  const getNotificationIcon = (notification) => {
    const text = `${notification.title || ""} ${
      notification.message || notification.description || ""
    }`.toLowerCase();

    if (
      text.includes("exceed") ||
      text.includes("overspend") ||
      text.includes("limit")
    ) {
      return <AlertTriangle size={21} />;
    }

    if (
      text.includes("budget") ||
      text.includes("expense")
    ) {
      return <Wallet size={21} />;
    }

    if (notification.isRead) {
      return <CircleCheck size={21} />;
    }

    return <Info size={21} />;
  };

  // ===================================
  // FORMAT DATE
  // ===================================

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ===================================
  // LOADING
  // ===================================

  if (loading) {
    return (
      <div className="notifications-container">
        <p className="notifications-loading">
          Loading TallyTeal notifications...
        </p>
      </div>
    );
  }

  // ===================================
  // MAIN PAGE
  // ===================================

  return (
    <div className="notifications-container">

      {/* POPUP ALERT */}

      {popupNotification && (
        <div className="spendwise-popup" role="status">
          <div className="spendwise-popup-icon">
            <BellRing size={24} />
          </div>

          <div className="spendwise-popup-content">
            <strong>
              {popupNotification.title || "New TallyTeal Alert"}
            </strong>

            <p>
              {popupNotification.message ||
                popupNotification.description ||
                "You have a new notification."}
            </p>
          </div>

          <button
            className="spendwise-popup-close"
            onClick={closePopup}
            aria-label="Close notification popup"
          >
            <X size={19} />
          </button>
        </div>
      )}

      {/* HEADER */}

      <div className="notifications-header">
        <div>
          <h1>Notifications</h1>
          <p>
            Stay updated on your budgets and spending activity.
          </p>
        </div>

        <div className="notifications-header-icon">
          <Bell size={28} />

          {unreadCount > 0 && (
            <span>{unreadCount}</span>
          )}
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="notifications-error">
          {error}
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div className="notifications-success">
          {success}
        </div>
      )}

      {/* SUMMARY */}

      <section className="notification-summary">
        <div className="notification-summary-card">
          <span>Total Notifications</span>
          <h2>{notifications.length}</h2>
        </div>

        <div className="notification-summary-card">
          <span>Unread Notifications</span>
          <h2 className="unread-number">
            {unreadCount}
          </h2>
        </div>

        <div className="notification-summary-card">
          <span>Read Notifications</span>
          <h2 className="read-number">
            {notifications.length - unreadCount}
          </h2>
        </div>
      </section>

      {/* NOTIFICATION ACTIONS */}

      <div className="notification-actions">
        <h2>Recent Activity</h2>

        <div>
          <button
            className="notification-refresh-btn"
            onClick={fetchNotifications}
            disabled={updating}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="mark-all-read-btn"
            onClick={markAllAsRead}
            disabled={updating || unreadCount === 0}
          >
            <CheckCheck size={17} />
            Mark All as Read
          </button>
        </div>
      </div>

      {/* NOTIFICATION LIST */}

      <section className="notification-list">
        {notifications.length === 0 ? (
          <div className="notification-empty">
            <Bell size={38} />

            <h3>No Notifications Yet</h3>

            <p>
              Budget alerts and other updates will appear here.
            </p>
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item._id}
              className={`notification-item ${
                item.isRead
                  ? "notification-read"
                  : "notification-unread"
              }`}
            >
              <div className="notification-item-icon">
                {getNotificationIcon(item)}
              </div>

              <div className="notification-item-content">
                <div className="notification-item-heading">
                  <h3>
                    {item.title || "TallyTeal Notification"}
                  </h3>

                  {!item.isRead && (
                    <span className="unread-badge">
                      New
                    </span>
                  )}
                </div>

                <p>
                  {item.message ||
                    item.description ||
                    "You have a new notification."}
                </p>

                <span className="notification-date">
                  {formatDate(item.createdAt)}
                </span>
              </div>

              {!item.isRead && (
                <button
                  className="mark-read-btn"
                  onClick={() => markAsRead(item._id)}
                  disabled={updating}
                  title="Mark as read"
                >
                  <Check size={18} />
                </button>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  );
}

export default Notifications;
