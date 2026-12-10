
const express = require("express");
const dotenv = require("dotenv");

// Load environment variables before importing routes
dotenv.config();

const cors = require("cors");
const path = require("path");

// Database connection
const connectDB = require("./config/db");

// Import routes
const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const budgetRoutes = require("./routes/budgetRoutes");
const insightsRoutes = require("./routes/insightsRoutes");
const reportRoutes = require("./routes/reportRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const passwordResetRoutes = require("./routes/passwordResetRoutes");
const aiRoutes = require("./routes/aiRoutes");
// Savings Goals
const savingsGoalRoutes = require("./routes/savingsGoalRoutes");

// Initialize Express
const app = express();

// ===================================
// TRUST RENDER PROXY
// ===================================

app.set("trust proxy", 1);

// ===================================
// MIDDLEWARE
// ===================================

app.use(cors());
app.use(express.json());

// Serve uploaded profile pictures
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// ===================================
// API ROUTES
// ===================================

// Authentication
app.use("/api/auth", authRoutes);

// Password Reset
app.use("/api/password-reset", passwordResetRoutes);

// Transactions
app.use("/api/transactions", transactionRoutes);

// Dashboard
app.use("/api/dashboard", dashboardRoutes);

// Analytics
app.use("/api/analytics", analyticsRoutes);

// AI
app.use("/api/ai", aiRoutes);

// Budgets
app.use("/api/budgets", budgetRoutes);

// Smart Insights
app.use("/api/insights", insightsRoutes);

// Reports
app.use("/api/reports", reportRoutes);

// Notifications
app.use("/api/notifications", notificationRoutes);

// Savings Goals
app.use("/api/savings-goals", savingsGoalRoutes);

// ===================================
// HOME API
// ===================================

app.get("/", (req, res) => {
  res.send("Welcome to TallyTeal API!");
});

// ===================================
// HEALTH CHECK
// ===================================

app.get("/api/health", (req, res) => {
  res.status(200).json({
    message: "TallyTeal API is running successfully",
  });
});

// ===================================
// DATABASE CONNECTION
// ===================================

connectDB();

// ===================================
// START SERVER
// ===================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`TallyTeal server running on port ${PORT}`);
});
