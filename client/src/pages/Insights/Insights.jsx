
import React, { useEffect, useState } from "react";
import {
  Lightbulb,
  TrendingUp,
  TrendingDown,
  Wallet,
  ShoppingBag,
  Repeat,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import API from "../../services/api";
import "./Insights.css";

const monthNames = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const categoryColors = [
  "#16856B",
  "#172B4D",
  "#E5A43B",
  "#D45B5B",
  "#64748B",
  "#8B5CF6",
  "#0891B2",
  "#DB2777",
];

function Insights() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
    },
  });

  const fetchInsights = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get(
        "/insights",
        getConfig()
      );

      setInsights(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load smart insights."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount || 0);

  const currentMonthName = insights?.period?.month
    ? monthNames[insights.period.month - 1]
    : "";

  const categorySpending = insights?.categorySpending || [];

  const highestAmount = Math.max(
    0,
    ...categorySpending.map((item) => Number(item.amount || 0))
  );

  const spendingChange = Number(
    insights?.spendingChangePercentage || 0
  );

  const spendingIncreased = spendingChange > 0;
  const spendingDecreased = spendingChange < 0;

  if (loading) {
    return (
      <div className="insights-container">
        <p className="insights-loading">
          Analysing your spending patterns...
        </p>
      </div>
    );
  }

  return (
    <div className="insights-container">

      {/* Header */}
      <div className="insights-header">
        <div>
          <div className="insights-title-row">
            <Sparkles size={25} />
            <h1>Smart Insights</h1>
          </div>

          <p>
            Understand your spending habits and discover
            ways to save money.
          </p>

          {currentMonthName && (
            <span className="insights-period">
              {currentMonthName} {insights.period.year}
            </span>
          )}
        </div>

        <button
          className="insights-refresh-btn"
          onClick={fetchInsights}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <p className="insights-error">{error}</p>
      )}

      {!error && insights && (
        <>
          {/* Summary Cards */}
          <section className="insights-summary">

            <div className="insights-summary-card">
              <div className="insights-card-icon expense-insight-icon">
                <Wallet size={22} />
              </div>

              <p>This Month's Expenses</p>

              <h2>
                {formatCurrency(insights.totalExpenses)}
              </h2>

              <span className="insights-card-description">
                Current month spending
              </span>
            </div>

            <div className="insights-summary-card">
              <div
                className={`insights-card-icon ${
                  spendingIncreased
                    ? "increase-insight-icon"
                    : "decrease-insight-icon"
                }`}
              >
                {spendingIncreased ? (
                  <TrendingUp size={22} />
                ) : (
                  <TrendingDown size={22} />
                )}
              </div>

              <p>Spending Change</p>

              <h2
                className={
                  spendingIncreased
                    ? "insight-increase"
                    : "insight-decrease"
                }
              >
                {spendingChange > 0 ? "+" : ""}
                {spendingChange.toFixed(2)}%
              </h2>

              <span className="insights-card-description">
                Compared with previous month
              </span>
            </div>

            <div className="insights-summary-card">
              <div className="insights-card-icon category-insight-icon">
                <ShoppingBag size={22} />
              </div>

              <p>Highest Spending</p>

              <h2 className="insights-category-value">
                {insights.highestSpendingCategory?.category ||
                  "No data"}
              </h2>

              <span className="insights-card-description">
                {formatCurrency(
                  insights.highestSpendingCategory?.amount
                )}
              </span>
            </div>

            <div className="insights-summary-card">
              <div className="insights-card-icon frequency-insight-icon">
                <Repeat size={22} />
              </div>

              <p>Most Frequent Category</p>

              <h2 className="insights-category-value">
                {insights.mostFrequentCategory?.category ||
                  "No data"}
              </h2>

              <span className="insights-card-description">
                {insights.mostFrequentCategory?.transactionCount || 0}
                {" "}transactions
              </span>
            </div>

          </section>

          {/* Comparison Section */}
          <section className="insights-comparison-card">
            <div className="insights-section-heading">
              <h2>Monthly Spending Comparison</h2>
              <p>Compare this month with the previous month.</p>
            </div>

            <div className="comparison-grid">
              <div className="comparison-item">
                <span>Current Month</span>
                <h2>
                  {formatCurrency(insights.totalExpenses)}
                </h2>
              </div>

              <div className="comparison-item">
                <span>Previous Month</span>
                <h2>
                  {formatCurrency(
                    insights.previousMonthExpenses
                  )}
                </h2>
              </div>
            </div>

            <div className="comparison-message">
              {spendingIncreased ? (
                <>
                  <TrendingUp size={19} />
                  Your spending increased by{" "}
                  {Math.abs(spendingChange).toFixed(2)}%
                  compared with last month.
                </>
              ) : spendingDecreased ? (
                <>
                  <TrendingDown size={19} />
                  Your spending decreased by{" "}
                  {Math.abs(spendingChange).toFixed(2)}%
                  compared with last month. Keep it up!
                </>
              ) : (
                <>
                  <Wallet size={19} />
                  Your spending is unchanged compared with
                  last month.
                </>
              )}
            </div>
          </section>

          {/* Category Breakdown */}
          <section className="insights-category-card">
            <div className="insights-section-heading">
              <h2>Category-wise Spending</h2>
              <p>See which categories use most of your money.</p>
            </div>

            {categorySpending.length === 0 ? (
              <div className="insights-empty">
                No category spending data available yet.
              </div>
            ) : (
              <div className="insights-category-list">

                {categorySpending.map((item, index) => {
                  const amount = Number(item.amount || 0);

                  const percentage =
                    highestAmount > 0
                      ? (amount / highestAmount) * 100
                      : 0;

                  return (
                    <div
                      className="insights-category-item"
                      key={item.category}
                    >
                      <div className="insights-category-top">
                        <div className="insights-category-name">
                          <span
                            className="insights-category-dot"
                            style={{
                              backgroundColor:
                                categoryColors[
                                  index % categoryColors.length
                                ],
                            }}
                          />

                          <strong>{item.category}</strong>
                        </div>

                        <strong>
                          {formatCurrency(amount)}
                        </strong>
                      </div>

                      <div className="insights-progress-track">
                        <div
                          className="insights-progress-fill"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor:
                              categoryColors[
                                index % categoryColors.length
                              ],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}

              </div>
            )}
          </section>

          {/* Saving Suggestion */}
          <section className="saving-suggestion-card">
            <div className="saving-suggestion-icon">
              <Lightbulb size={26} />
            </div>

            <div className="saving-suggestion-content">
              <span>PERSONALIZED SAVING TIP</span>

              <h2>Smart Saving Suggestion</h2>

              <p>
                {insights.savingSuggestion ||
                  "Keep tracking your expenses regularly to discover opportunities to save."}
              </p>
            </div>
          </section>
        </>
      )}

    </div>
  );
}

export default Insights;
