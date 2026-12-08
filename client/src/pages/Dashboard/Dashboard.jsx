
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  Receipt,
  Bell,
  Target,
  Plus,
  BarChart3,
  FileSpreadsheet,
} from "lucide-react";

import API from "../../services/api";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    balance: 0,
    totalTransactions: 0,
  });

  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [monthly, setMonthly] = useState({
    income: 0,
    expenses: 0,
    savings: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ===================================
  // FETCH DASHBOARD DATA
  // ===================================

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const token = localStorage.getItem("spendwiseToken");

        const config = {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        };

        const results = await Promise.allSettled([
          API.get("/dashboard", config),
          API.get("/transactions", config),
          API.get("/budgets/summary", config),
          API.get("/notifications", config),
        ]);

        // Dashboard summary
        if (results[0].status === "fulfilled") {
          const dashboardData = results[0].value.data.summary;

          if (dashboardData) {
            setSummary({
              totalIncome: dashboardData.totalIncome || 0,
              totalExpenses: dashboardData.totalExpenses || 0,
              balance: dashboardData.balance || 0,
              totalTransactions:
                dashboardData.totalTransactions || 0,
            });
          }
        } else {
          throw results[0].reason;
        }

        // Transactions and monthly calculations
        if (results[1].status === "fulfilled") {
          const transactionList =
            results[1].value.data.transactions || [];

          setTransactions(transactionList);

          const now = new Date();
          const currentMonth = now.getMonth();
          const currentYear = now.getFullYear();

          const currentMonthTransactions = transactionList.filter(
            (transaction) => {
              const transactionDate = new Date(transaction.date);

              return (
                !Number.isNaN(transactionDate.getTime()) &&
                transactionDate.getMonth() === currentMonth &&
                transactionDate.getFullYear() === currentYear
              );
            }
          );

          const monthlyIncome = currentMonthTransactions
            .filter((item) => item.type === "income")
            .reduce(
              (total, item) => total + Number(item.amount || 0),
              0
            );

          const monthlyExpenses = currentMonthTransactions
            .filter((item) => item.type === "expense")
            .reduce(
              (total, item) => total + Number(item.amount || 0),
              0
            );

          setMonthly({
            income: monthlyIncome,
            expenses: monthlyExpenses,
            savings: monthlyIncome - monthlyExpenses,
          });
        }

        // Budgets
        if (results[2].status === "fulfilled") {
          setBudgets(results[2].value.data.budgets || []);
        }

        // Notifications
        if (results[3].status === "fulfilled") {
          const notificationList =
            results[3].value.data.notifications || [];

          setNotifications(
            notificationList.filter((item) => !item.isRead).slice(0, 4)
          );
        }
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  // ===================================
  // FORMAT CURRENCY
  // ===================================

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount) || 0);
  };

  // ===================================
  // FORMAT DATE
  // ===================================

  const formatDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const currentMonthName = new Date().toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  // ===================================
  // USER NAME
  // ===================================

  const getUserName = () => {
    try {
      const user = JSON.parse(
        localStorage.getItem("spendwiseUser") || "{}"
      );

      return user.name || user.fullName || "User";
    } catch {
      return "User";
    }
  };

  const getInitial = () => getUserName().charAt(0).toUpperCase();

  // ===================================
  // LOADING
  // ===================================

  if (loading) {
    return (
      <div className="dashboard-loading">
        Loading your SpendWise dashboard...
      </div>
    );
  }

  // ===================================
  // MAIN DASHBOARD
  // ===================================

  return (
    <div className="dashboard-container">

      {/* HEADER */}

      <header className="dashboard-header">
        <div>
          <h1>SpendWise</h1>
          <p>Track Smart. Spend Better.</p>
        </div>

        <div className="dashboard-user">
          <div className="user-avatar">{getInitial()}</div>
          <span>Welcome, {getUserName()}</span>
        </div>
      </header>

      {/* WELCOME */}

      <section className="dashboard-welcome">
        <div>
          <h2>Dashboard</h2>
          <p>
            Here's an overview of your financial activity.
          </p>
        </div>

        <button
          className="add-transaction-btn"
          onClick={() => navigate("/transactions/add")}
        >
          <Plus size={18} />
          Add Transaction
        </button>
      </section>

      {error && (
        <p className="dashboard-error">{error}</p>
      )}

      {/* OVERALL SUMMARY */}

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <h3>Overall Financial Summary</h3>
          <span>All recorded transactions</span>
        </div>

        <section className="summary-cards">

          <div className="summary-card">
            <div className="card-icon income-icon">
              <TrendingUp size={24} />
            </div>
            <p>Total Income</p>
            <h2>{formatCurrency(summary.totalIncome)}</h2>
            <span className="card-note">Your total earnings</span>
          </div>

          <div className="summary-card">
            <div className="card-icon expense-icon">
              <TrendingDown size={24} />
            </div>
            <p>Total Expenses</p>
            <h2>{formatCurrency(summary.totalExpenses)}</h2>
            <span className="card-note">Your total spending</span>
          </div>

          <div className="summary-card">
            <div className="card-icon balance-icon">
              <Wallet size={24} />
            </div>
            <p>Available Balance</p>
            <h2>{formatCurrency(summary.balance)}</h2>
            <span className="card-note">Income minus expenses</span>
          </div>

          <div className="summary-card">
            <div className="card-icon savings-icon">
              <Receipt size={24} />
            </div>
            <p>Total Transactions</p>
            <h2>{summary.totalTransactions}</h2>
            <span className="card-note">All recorded transactions</span>
          </div>

        </section>
      </section>

      {/* MONTHLY SUMMARY */}

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <h3>Monthly Financial Summary</h3>
          <span>{currentMonthName}</span>
        </div>

        <section className="summary-cards monthly-summary-cards">

          <div className="summary-card">
            <div className="card-icon income-icon">
              <TrendingUp size={24} />
            </div>
            <p>Monthly Income</p>
            <h2>{formatCurrency(monthly.income)}</h2>
            <span className="card-note">Income this month</span>
          </div>

          <div className="summary-card">
            <div className="card-icon expense-icon">
              <TrendingDown size={24} />
            </div>
            <p>Monthly Expenses</p>
            <h2>{formatCurrency(monthly.expenses)}</h2>
            <span className="card-note">Expenses this month</span>
          </div>

          <div className="summary-card">
            <div className="card-icon savings-icon">
              <PiggyBank size={24} />
            </div>
            <p>Monthly Savings</p>
            <h2>{formatCurrency(monthly.savings)}</h2>
            <span className="card-note">
              Monthly income minus expenses
            </span>
          </div>

        </section>
      </section>

      {/* QUICK ACTIONS */}

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <h3>Quick Actions</h3>
          <span>Manage your finances</span>
        </div>

        <div className="dashboard-quick-actions">
          <button onClick={() => navigate("/transactions/add")}>
            <Plus size={21} />
            <span>Add Transaction</span>
          </button>

          <button onClick={() => navigate("/budgets")}>
            <Target size={21} />
            <span>Manage Budgets</span>
          </button>

          <button onClick={() => navigate("/analytics")}>
            <BarChart3 size={21} />
            <span>View Analytics</span>
          </button>

          <button onClick={() => navigate("/reports")}>
            <FileSpreadsheet size={21} />
            <span>Download Reports</span>
          </button>
        </div>
      </section>

      {/* BOTTOM PANELS */}

      <section className="dashboard-bottom">

        {/* RECENT TRANSACTIONS */}

        <div className="dashboard-panel">
          <div className="recent-heading">
            <h3>Recent Transactions</h3>

            <button
              className="view-all-btn"
              onClick={() => navigate("/transactions")}
            >
              View All
            </button>
          </div>

          {transactions.length === 0 ? (
            <div className="empty-state">
              <Wallet size={38} />
              <p>No transactions yet</p>
              <span>
                Start adding your income and expenses.
              </span>
            </div>
          ) : (
            <div className="recent-transactions-list">
              {transactions.slice(0, 5).map((transaction) => (
                <div
                  className="recent-transaction-item"
                  key={transaction._id}
                >
                  <div className="recent-transaction-info">
                    <h4>{transaction.category}</h4>
                    <p>
                      {transaction.description ||
                        transaction.category}
                    </p>
                    <span>{formatDate(transaction.date)}</span>
                  </div>

                  <strong
                    className={
                      transaction.type === "income"
                        ? "income-text"
                        : "expense-text"
                    }
                  >
                    {transaction.type === "income" ? "+" : "-"}
                    {formatCurrency(transaction.amount)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* BUDGET OVERVIEW */}

        <div className="dashboard-panel">
          <div className="recent-heading">
            <h3>Budget Overview</h3>

            <button
              className="view-all-btn"
              onClick={() => navigate("/budgets")}
            >
              View Budgets
            </button>
          </div>

          {budgets.length === 0 ? (
            <div className="empty-state">
              <Target size={38} />
              <p>No budgets available</p>
              <span>Create a budget to track your spending.</span>
            </div>
          ) : (
            <div className="dashboard-budget-list">
              {budgets.slice(0, 4).map((budget) => {
                const percentage = Math.min(
                  Number(budget.percentageUsed) || 0,
                  100
                );

                return (
                  <div
                    className="dashboard-budget-item"
                    key={budget._id}
                  >
                    <div className="dashboard-budget-heading">
                      <strong>{budget.category}</strong>
                      <span>
                        {Number(budget.percentageUsed || 0).toFixed(1)}%
                      </span>
                    </div>

                    <div className="dashboard-budget-progress">
                      <div
                        className={
                          Number(budget.percentageUsed) >= 100
                            ? "budget-progress-danger"
                            : Number(budget.percentageUsed) >= 80
                            ? "budget-progress-warning"
                            : "budget-progress-normal"
                        }
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="dashboard-budget-details">
                      <span>
                        Spent: {formatCurrency(budget.spent)}
                      </span>
                      <span>
                        Limit: {formatCurrency(budget.budgetAmount)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RECENT NOTIFICATIONS */}

        <div className="dashboard-panel">
          <div className="recent-heading">
            <h3>Recent Notifications</h3>

            <button
              className="view-all-btn"
              onClick={() => navigate("/notifications")}
            >
              View All
            </button>
          </div>

          {notifications.length === 0 ? (
            <div className="empty-state">
              <Bell size={38} />
              <p>No unread notifications</p>
              <span>You're all caught up!</span>
            </div>
          ) : (
            <div className="dashboard-notification-list">
              {notifications.map((item) => (
                <div
                  className="dashboard-notification-item"
                  key={item._id}
                >
                  <Bell size={19} />

                  <div>
                    <strong>
                      {item.title || "SpendWise Alert"}
                    </strong>
                    <p>
                      {item.message ||
                        item.description ||
                        "You have a new notification."}
                    </p>
                    <span>{formatDate(item.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </section>
    </div>
  );
}

export default Dashboard;
