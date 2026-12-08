
import React, { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Receipt,
  Wallet,
  ChartNoAxesCombined,
  LogOut,
  Menu,
  X,
  UserRound,
  Lightbulb,
  FileSpreadsheet,
  Bell,
} from "lucide-react";

import API from "../../services/api";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
    },
  });

  // ===================================
  // FETCH UNREAD NOTIFICATION COUNT
  // ===================================

  const fetchUnreadCount = async () => {
    const token = localStorage.getItem("spendwiseToken");

    if (!token) {
      setUnreadCount(0);
      return;
    }

    try {
      const response = await API.get(
        "/notifications",
        getConfig()
      );

      setUnreadCount(response.data.unreadCount || 0);
    } catch (error) {
      console.error(
        "Unable to fetch notification count:",
        error
      );
    }
  };

  // ===================================
  // AUTOMATIC REFRESH
  // ===================================

  useEffect(() => {
    fetchUnreadCount();

    const intervalId = window.setInterval(
      fetchUnreadCount,
      15000
    );

    return () => window.clearInterval(intervalId);
  }, []);

  // ===================================
  // NAVIGATION LINKS
  // ===================================

  const navLinks = [
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Transactions",
      path: "/transactions",
      icon: Receipt,
    },
    {
      name: "Budgets",
      path: "/budgets",
      icon: Wallet,
    },
    {
      name: "Analytics",
      path: "/analytics",
      icon: ChartNoAxesCombined,
    },
    {
      name: "Smart Insights",
      path: "/insights",
      icon: Lightbulb,
    },
    {
      name: "Reports",
      path: "/reports",
      icon: FileSpreadsheet,
    },
    {
      name: "Profile",
      path: "/profile",
      icon: UserRound,
    },
  ];

  // ===================================
  // LOGOUT
  // ===================================

  const handleLogout = () => {
    localStorage.removeItem("spendwiseToken");
    localStorage.removeItem("spendwiseUser");

    setUnreadCount(0);
    setMenuOpen(false);

    navigate("/login", { replace: true });
  };

  const closeMenu = () => {
    setMenuOpen(false);
  };

  // ===================================
  // NOTIFICATIONS NAVIGATION
  // ===================================

  const openNotifications = () => {
    setMenuOpen(false);
    navigate("/notifications");
  };

  // ===================================
  // MAIN NAVBAR
  // ===================================

  return (
    <header className="navbar">
      <div className="navbar-container">

        {/* LOGO */}

        <NavLink
          to="/dashboard"
          className="navbar-brand"
          onClick={closeMenu}
        >
          <div className="navbar-logo-icon">
            <Wallet size={23} />
          </div>

          <div className="navbar-brand-text">
            <h2>SpendWise</h2>
            <span>Track Smart. Spend Better.</span>
          </div>
        </NavLink>

        {/* RIGHT SIDE ACTIONS */}

        <div className="navbar-right-actions">

          {/* NOTIFICATION BELL */}

          <button
            className="navbar-notification-btn"
            onClick={openNotifications}
            aria-label={`Notifications. ${unreadCount} unread`}
            title="Notifications"
          >
            <Bell size={22} />

            {unreadCount > 0 && (
              <span className="navbar-notification-badge">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* MOBILE MENU BUTTON */}

          <button
            className="mobile-menu-btn"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={25} /> : <Menu size={25} />}
          </button>

        </div>

        {/* NAVIGATION */}

        <nav
          className={`navbar-links ${
            menuOpen ? "navbar-links-open" : ""
          }`}
        >
          {navLinks.map((link) => {
            const Icon = link.icon;

            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/dashboard"}
                className={({ isActive }) =>
                  `navbar-link ${isActive ? "active" : ""}`
                }
                onClick={closeMenu}
              >
                <Icon size={18} />
                <span>{link.name}</span>
              </NavLink>
          );
          })}

          {/* LOGOUT */}

          <button
            className="navbar-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>

        </nav>
      </div>
    </header>
  );
}

export default Navbar;
