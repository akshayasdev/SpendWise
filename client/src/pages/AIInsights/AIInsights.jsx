
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Lightbulb,
  PiggyBank,
  RefreshCw,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";
import API from "../../services/api";
import "./AIInsights.css";

const authConfig = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
  },
});

const formatCurrency = (value = 0) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const AIInsights = () => {
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadInsights = async () => {
    setLoading(true);
    setError("");

    try {
      const config = authConfig();

      const results = await Promise.all([
        API.get("/transactions", config),
        API.get("/budgets/summary", config),
        API.get("/savings-goals", config),
      ]);

      setTransactions(results[0].data?.transactions || []);
      setBudgets(results[1].data?.budgets || []);
      setGoals(results[2].data?.goals || []);
    } catch (err) {
      console.error("Unable to load AI insights:", err);
      setError(
        err.response?.data?.message ||
          "We couldn't load your financial data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInsights();
  }, []);

  const insights = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const monthlyTransactions = transactions.filter((transaction) => {
      const date = new Date(transaction.date);
      return (
        !Number.isNaN(date.getTime()) &&
        date.getMonth() === currentMonth &&
        date.getFullYear() === currentYear
      );
    });

    const expenses = monthlyTransactions.filter(
      (transaction) =>
        String(transaction.type).toLowerCase() === "expense"
    );

    const income = monthlyTransactions.filter(
      (transaction) =>
        String(transaction.type).toLowerCase() === "income"
    );

    const totalExpenses = expenses.reduce(
      (sum, transaction) => sum + (Number(transaction.amount) || 0),
      0
    );

    const totalIncome = income.reduce(
      (sum, transaction) => sum + (Number(transaction.amount) || 0),
      0
    );

    const categoryTotals = {};

    expenses.forEach((transaction) => {
      const category = transaction.category || "Other";
      categoryTotals[category] =
        (categoryTotals[category] || 0) +
        (Number(transaction.amount) || 0);
    });

    const topCategory = Object.entries(categoryTotals).sort(
      (a, b) => b[1] - a[1]
    )[0];

    const budgetWarnings = budgets.filter((budget) => {
      const limit = Number(budget.budgetAmount) || 0;
      const spent = Number(budget.spent) || 0;
      return limit > 0 && spent >= limit * 0.8;
    });

    const activeGoals = goals.filter(
      (goal) => String(goal.status).toLowerCase() !== "completed"
    );

    const totalSaved = goals.reduce(
      (sum, goal) => sum + (Number(goal.savedAmount) || 0),
      0
    );

    const totalTarget = goals.reduce(
      (sum, goal) => sum + (Number(goal.targetAmount) || 0),
      0
    );

    const savingRate =
      totalIncome > 0
        ? Math.max(0, ((totalIncome - totalExpenses) / totalIncome) * 100)
        : 0;

    const suggestions = [];

    if (totalIncome === 0 && totalExpenses === 0) {
      suggestions.push(
        "Add your income and expense transactions to receive personalized monthly insights."
      );
    } else {
      if (totalExpenses > totalIncome && totalIncome > 0) {
        suggestions.push(
          "Your expenses are higher than your income this month. Review non-essential spending."
        );
      } else if (totalIncome > totalExpenses) {
        suggestions.push(
          `You have ${formatCurrency(totalIncome - totalExpenses)} remaining after this month's recorded expenses. Consider allocating some of it to savings.`
        );
      }

      if (topCategory) {
        suggestions.push(
          `${topCategory[0]} is your highest spending category at ${formatCurrency(topCategory[1])}. Check whether you can reduce this expense.`
        );
      }

      if (budgetWarnings.length > 0) {
        suggestions.push(
          `${budgetWarnings.length} budget${budgetWarnings.length > 1 ? "s are" : " is"} at least 80% used. Monitor these categories before spending more.`
        );
      }

      if (activeGoals.length > 0) {
        suggestions.push(
          `You have ${activeGoals.length} active savings goal${activeGoals.length > 1 ? "s" : ""}. Small, regular contributions can help you reach them.`
        );
      }

      if (suggestions.length === 0) {
        suggestions.push(
          "Keep recording your transactions regularly to maintain a clear picture of your finances."
        );
      }
    }

    return {
      totalExpenses,
      totalIncome,
      balance: totalIncome - totalExpenses,
      topCategory,
      categoryTotals: Object.entries(categoryTotals).sort(
        (a, b) => b[1] - a[1]
      ),
      budgetWarnings,
      activeGoals,
      totalSaved,
      totalTarget,
      savingRate,
      suggestions,
      transactionCount: monthlyTransactions.length,
    };
  }, [transactions, budgets, goals]);

  if (loading) {
    return (
      <div className="ai-insights-page">
        <div className="ai-insights-loading">
          <RefreshCw className="spin" size={28} />
          <p>Analyzing your financial data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ai-insights-page">
      <div className="ai-insights-header">
        <div>
          <span className="ai-insights-eyebrow">
            <Activity size={16} /> YOUR FINANCIAL OVERVIEW
          </span>
          <h1>AI Financial Insights</h1>
          <p>
            Understand your spending habits and discover ways to save.
          </p>
        </div>

        <button
          className="ai-insights-refresh"
          onClick={loadInsights}
          type="button"
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="ai-insights-demo-note">
        <Lightbulb size={18} />
        <span>
          Insights are currently generated from your recorded financial data
          using local analysis. OpenAI integration can be enabled later.
        </span>
      </div>

      {error && (
        <div className="ai-insights-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
          <button type="button" onClick={loadInsights}>
            Try again
          </button>
        </div>
      )}

      {!error && (
        <>
          <section className="ai-insights-stats">
            <div className="ai-insight-stat">
              <div className="ai-insight-stat-icon income">
                <ArrowUpRight size={21} />
              </div>
              <span>Monthly Income</span>
              <strong>{formatCurrency(insights.totalIncome)}</strong>
            </div>

            <div className="ai-insight-stat">
              <div className="ai-insight-stat-icon expense">
                <ArrowDownRight size={21} />
              </div>
              <span>Monthly Expenses</span>
              <strong>{formatCurrency(insights.totalExpenses)}</strong>
            </div>

            <div className="ai-insight-stat">
              <div className="ai-insight-stat-icon balance">
                <Wallet size={21} />
              </div>
              <span>Remaining Balance</span>
              <strong>{formatCurrency(insights.balance)}</strong>
            </div>

            <div className="ai-insight-stat">
              <div className="ai-insight-stat-icon savings">
                <PiggyBank size={21} />
              </div>
              <span>Recorded Savings</span>
              <strong>{formatCurrency(insights.totalSaved)}</strong>
            </div>
          </section>

          <section className="ai-insights-grid">
            <div className="ai-insights-card">
              <div className="ai-insights-card-title">
                <TrendingUp size={19} />
                <h2>Spending Analysis</h2>
              </div>

              {insights.topCategory ? (
                <>
                  <p className="ai-insights-description">
                    Your highest spending category this month is:
                  </p>
                  <h3>{insights.topCategory[0]}</h3>
                  <strong className="ai-insights-highlight">
                    {formatCurrency(insights.topCategory[1])}
                  </strong>

                  <div className="ai-insights-category-list">
                    {insights.categoryTotals.map(([category, amount]) => (
                      <div className="ai-insights-category" key={category}>
                        <div>
                          <span>{category}</span>
                          <strong>{formatCurrency(amount)}</strong>
                        </div>
                        <div className="ai-insights-progress">
                          <span
                            style={{
                              width: `${
                                insights.totalExpenses > 0
                                  ? (amount / insights.totalExpenses) * 100
                                  : 0
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="ai-insights-empty">
                  No expense transactions recorded this month yet.
                </p>
              )}
            </div>

            <div className="ai-insights-card">
              <div className="ai-insights-card-title">
                <AlertTriangle size={19} />
                <h2>Budget Alerts</h2>
              </div>

              {insights.budgetWarnings.length > 0 ? (
                <div className="ai-insights-alert-list">
                  {insights.budgetWarnings.map((budget, index) => {
                    const limit = Number(budget.budgetAmount) || 0;
                    const spent = Number(budget.spent) || 0;
                    const percentage =
                      limit > 0 ? (spent / limit) * 100 : 0;

                    return (
                      <div className="ai-insights-alert" key={budget._id || index}>
                        <strong>{budget.category || "Budget"}</strong>
                        <span>
                          {formatCurrency(spent)} of {formatCurrency(limit)}
                        </span>
                        <div className="ai-insights-progress warning">
                          <span
                            style={{
                              width: `${Math.min(percentage, 100)}%`,
                            }}
                          />
                        </div>
                        <small>
                          {percentage >= 100
                            ? "Budget limit reached or exceeded"
                            : `${Math.round(percentage)}% of budget used`}
                        </small>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="ai-insights-empty">
                  No budget warnings. Keep monitoring your spending.
                </p>
              )}
            </div>

            <div className="ai-insights-card">
              <div className="ai-insights-card-title">
                <Target size={19} />
                <h2>Savings Goals</h2>
              </div>

              <div className="ai-insights-goal-summary">
                <strong>{formatCurrency(insights.totalSaved)}</strong>
                <span>
                  saved out of {formatCurrency(insights.totalTarget)}
                </span>
              </div>

              <div className="ai-insights-progress">
                <span
                  style={{
                    width: `${
                      insights.totalTarget > 0
                        ? Math.min(
                            (insights.totalSaved / insights.totalTarget) * 100,
                            100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>

              <p className="ai-insights-description">
                {insights.activeGoals.length} active savings goal
                {insights.activeGoals.length === 1 ? "" : "s"}
              </p>
            </div>

            <div className="ai-insights-card">
              <div className="ai-insights-card-title">
                <Lightbulb size={19} />
                <h2>Smart Suggestions</h2>
              </div>

              <div className="ai-insights-suggestions">
                {insights.suggestions.map((suggestion, index) => (
                  <div className="ai-insights-suggestion" key={index}>
                    <span>{index + 1}</span>
                    <p>{suggestion}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <p className="ai-insights-footer">
            Based on {insights.transactionCount} transaction
            {insights.transactionCount === 1 ? "" : "s"} recorded this month.
            These insights are informational, not financial advice.
          </p>
        </>
      )}
    </div>
  );
};

export default AIInsights;
