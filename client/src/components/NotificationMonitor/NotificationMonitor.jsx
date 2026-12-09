
import React, { useEffect, useRef, useState } from "react";
import { BellRing, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import API from "../../services/api";

function NotificationMonitor() {
  const location = useLocation();

  const [popupNotification, setPopupNotification] = useState(null);

  const knownNotificationIds = useRef(null);
  const audioContextRef = useRef(null);
  const popupTimerRef = useRef(null);

  // ===================================
  // UNLOCK AUDIO ON FIRST USER INTERACTION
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
      } catch (error) {
        console.error("Audio unlock error:", error);
      }
    };

    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);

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
      gainNode.gain.exponentialRampToValueAtTime(0.18, now + 0.03);
      gainNode.gain.setValueAtTime(0.18, now + 0.15);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      oscillator.start(now);
      oscillator.stop(now + 0.36);
    } catch (error) {
      console.error("Notification sound error:", error);
    }
  };

  // ===================================
  // SHOW POPUP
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
      window.Notification.permission !== "granted"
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
    } catch (error) {
      console.error("Desktop notification error:", error);
    }
  };

  // ===================================
  // GLOBAL NOTIFICATION MONITOR
  // ===================================

  useEffect(() => {
    let isMounted = true;
    let intervalId;

    // Notifications.jsx already checks for new alerts
    // while its own page is open. Avoid duplicate alerts.
    if (location.pathname === "/notifications") {
      return undefined;
    }

    const getConfig = () => ({
      headers: {
        Authorization: `Bearer ${localStorage.getItem(
          "spendwiseToken"
        )}`,
      },
    });

    const checkNotifications = async () => {
      try {
        const response = await API.get(
          "/notifications",
          getConfig()
        );

        if (!isMounted) return;

        const list = response.data.notifications || [];

        // First request establishes the baseline.
        // Old notifications must not trigger sounds.
        if (knownNotificationIds.current === null) {
          knownNotificationIds.current = new Set(
            list.map((item) => item._id)
          );
          return;
        }

        const previousIds = knownNotificationIds.current;

        const newUnreadNotifications = list.filter(
          (item) =>
            !previousIds.has(item._id) && !item.isRead
        );

        if (newUnreadNotifications.length > 0) {
          const latestNotification = newUnreadNotifications[0];

          // Play sound automatically.
          playNotificationSound();

          // Show in-app popup.
          showPopup(latestNotification);

          // Show desktop notification if permission is granted.
          showDesktopNotification(latestNotification);
        }

        knownNotificationIds.current = new Set(
          list.map((item) => item._id)
        );
      } catch (error) {
        console.error(
          "Global notification check failed:",
          error
        );
      }
    };

    const startMonitoring = async () => {
      await checkNotifications();

      if (isMounted) {
        intervalId = window.setInterval(
          checkNotifications,
          15000
        );
      }
    };

    startMonitoring();

    return () => {
      isMounted = false;

      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [location.pathname]);

  // ===================================
  // CLEANUP POPUP TIMER
  // ===================================

  useEffect(() => {
    return () => {
      if (popupTimerRef.current) {
        window.clearTimeout(popupTimerRef.current);
      }
    };
  }, []);

  // ===================================
  // POPUP UI
  // ===================================

  if (!popupNotification) {
    return null;
  }

  return (
    <div
      className="spendwise-popup"
      role="status"
      aria-live="polite"
    >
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
  );
}

export default NotificationMonitor;
