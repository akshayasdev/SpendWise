
import React from "react";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";

import Navbar from "./components/Navbar/Navbar";

import Login from "./pages/Login/Login";
import Register from "./pages/Register/Register";
import ResetPassword from "./pages/ResetPassword/ResetPassword";

import Dashboard from "./pages/Dashboard/Dashboard";
import Transactions from "./pages/Transactions/Transactions";
import AddTransaction from "./pages/Transactions/AddTransaction";
import Budgets from "./pages/Budgets/Budgets";
import Analytics from "./pages/Analytics/Analytics";
import Profile from "./pages/Profile/Profile";
import Insights from "./pages/Insights/Insights";
import Reports from "./pages/Reports/Reports";
import Notifications from "./pages/Notifications/Notifications";

// Common layout for all SpendWise application pages
function MainLayout() {
  return (
    <>
      <Navbar />

      <main>
        <Outlet />
      </main>
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Pages - Without Navbar */}

        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/reset-password/:token"
          element={<ResetPassword />}
        />

        {/* All SpendWise Pages - With Navbar */}

        <Route element={<MainLayout />}>

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/transactions"
            element={<Transactions />}
          />

          <Route
            path="/transactions/add"
            element={<AddTransaction />}
          />

          <Route
            path="/budgets"
            element={<Budgets />}
          />

          <Route
            path="/analytics"
            element={<Analytics />}
          />

          <Route
            path="/insights"
            element={<Insights />}
          />

          <Route
            path="/reports"
            element={<Reports />}
          />

          <Route
            path="/profile"
            element={<Profile />}
          />

          <Route
            path="/notifications"
            element={<Notifications />}
          />

        </Route>

        {/* Unknown Routes */}

        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
