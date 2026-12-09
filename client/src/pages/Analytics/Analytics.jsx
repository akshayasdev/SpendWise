
import React, { useEffect, useState } from "react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Label,
} from "recharts";

import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Receipt,
  RefreshCw,
  Sparkles,
  CalendarDays,
  Target,
} from "lucide-react";

import API from "../../services/api";
import "./Analytics.css";

const COLORS = [
  "#087F6A",
  "#35A88F",
  "#E5A43B",
  "#DC5555",
  "#668078",
  "#8B5CF6",
  "#0891B2",
  "#DB2777",
];

const monthNames = [
  "Jan", "Feb", "Mar", "Apr",
  "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec",
];

// CUSTOM CHART TOOLTIP
function CustomTooltip({ active, payload, label, formatCurrency }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  return (
    <div
      style={{
        background: "#FFFFFF",
        padding: "13px 16px",
        border: "1px solid #DCEBE4",
        borderRadius: "12px",
        boxShadow: "0 8px 25px rgba(24,59,53,0.12)",
        minWidth: "150px",
      }}
    >
      <p
        style={{
          color: "#183B35",
          fontWeight: 700,
          fontSize: "13px",
          marginBottom: "10px",
        }}
      >
        {label || payload[0].name}
      </p>

      {payload.map((item, index) => (
        <div
          key={`${item.dataKey || item.name}-${index}`}
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
            marginTop: "7px",
            fontSize: "12px",
          }}
        >
          <span style={{ color: item.color || item.fill }}>
            {item.name || item.dataKey}
          </span>

          <strong style={{ color: "#183B35" }}>
            {formatCurrency(item.value)}
          </strong>
        </div>
      ))}
    </div>
  );
}

// DOUGHNUT CENTER LABEL
function DoughnutCenterLabel({ viewBox, formatCurrency, total }) {
  const { cx, cy } = viewBox || {};

  if (cx === undefined || cy === undefined) {
    return null;
  }

  return (
    <g>
      <text
        x={cx}
        y={cy - 9}
        textAnchor="middle"
        fill="#91A49D"
        fontSize="11"
      >
        Total Expenses
      </text>

      <text
        x={cx}
        y={cy + 16}
        textAnchor="middle"
        fill="#183B35"
        fontSize="17"
        fontWeight="700"
      >
        {formatCurrency(total)}
      </text>
    </g>
  );
}

function Analytics() {
  const [categoryData, setCategoryData] = useState([]);
  const [monthlyData, setMonthlyData] = useState([]);

  const [totalExpenses, setTotalExpenses] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [trendRange, setTrendRange] = useState("all");

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
    },
  });

  // FETCH ANALYTICS
  const fetchAnalytics = async () => {
    try {
      setRefreshing(true);
      setError("");

      const [categoryResponse, monthlyResponse] =
        await Promise.all([
          API.get("/analytics/categories", getConfig()),
          API.get("/analytics/monthly", getConfig()),
        ]);

      setCategoryData(
        categoryResponse.data.categories || []
      );

      setTotalExpenses(
        Number(categoryResponse.data.totalExpenses || 0)
      );

      const formattedMonthlyData = (
        monthlyResponse.data.monthlyData || []
      )
        .map((item) => ({
          ...item,
          monthLabel: `${monthNames[item.month - 1]} ${item.year}`,
          income: Number(item.income || 0),
          expenses: Number(item.expenses || 0),
          balance: Number(item.balance || 0),
          totalTransactions: Number(item.totalTransactions || 0),
        }))
        .sort(
          (a, b) =>
            a.year - b.year || a.month - b.month
        );

      setMonthlyData(formattedMonthlyData);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load analytics. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  // CURRENCY FORMATTING
  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  // CHART AXIS CURRENCY
  const formatAxisCurrency = (amount) => {
    if (amount >= 100000) {
      return `₹${(amount / 100000).toFixed(1)}L`;
    }

    if (amount >= 1000) {
      return `₹${(amount / 1000).toFixed(0)}k`;
    }

    return `₹${amount}`;
  };

  // OVERALL FINANCIAL CALCULATIONS
  const totalIncome = monthlyData.reduce(
    (sum, item) => sum + item.income,
    0
  );

  const totalTransactions = monthlyData.reduce(
    (sum, item) => sum + item.totalTransactions,
    0
  );

  const totalBalance = totalIncome - totalExpenses;

  const savingsRate =
    totalIncome > 0
      ? (totalBalance / totalIncome) * 100
      : 0;

  const topCategory = categoryData.length
    ? categoryData.reduce((highest, item) =>
        Number(item.totalAmount) >
        Number(highest.totalAmount)
          ? item
          : highest
      )
    : null;

  const topCategoryPercentage =
    topCategory && totalExpenses > 0
      ? (Number(topCategory.totalAmount) / totalExpenses) * 100
      : 0;

  // MONTHLY CHART FILTER
  const filteredMonthlyData =
    trendRange === "all"
      ? monthlyData
      : monthlyData.slice(-Number(trendRange));

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="analytics-container">
        <p className="analytics-loading">
          Loading your financial insights...
        </p>
      </div>
    );
  }

  return (
    <div className="analytics-container">

      {/* HEADER */}
      <div className="analytics-header">
        <div>
          <h1>Financial Analytics</h1>

          <p>
            Understand your financial habits and make smarter
            spending decisions.
          </p>
        </div>

        <button
          className="analytics-refresh-btn"
          onClick={fetchAnalytics}
          disabled={refreshing}
          type="button"
        >
          <RefreshCw
            size={16}
            style={{
              marginRight: "8px",
              verticalAlign: "middle",
              animation: refreshing
                ? "analyticsSpin 1s linear infinite"
                : "none",
            }}
          />

          {refreshing ? "Refreshing..." : "Refresh Data"}
        </button>
      </div>

      {error && (
        <p className="analytics-error">
          {error}
        </p>
      )}

      {/* SUMMARY CARDS */}
      <section className="analytics-summary">

        <div className="analytics-summary-card">
          <div className="analytics-icon expense-analytics-icon">
            <TrendingDown size={23} />
          </div>

          <p>Total Expenses</p>
          <h2>{formatCurrency(totalExpenses)}</h2>
        </div>

        <div className="analytics-summary-card">
          <div className="analytics-icon income-analytics-icon">
            <TrendingUp size={23} />
          </div>

          <p>Total Income</p>
          <h2>{formatCurrency(totalIncome)}</h2>
        </div>

        <div className="analytics-summary-card">
          <div className="analytics-icon balance-analytics-icon">
            <Wallet size={23} />
          </div>

          <p>Net Balance</p>
          <h2>{formatCurrency(totalBalance)}</h2>
        </div>

        <div className="analytics-summary-card">
          <div className="analytics-icon transactions-analytics-icon">
            <Receipt size={23} />
          </div>

          <p>Total Transactions</p>
          <h2>{totalTransactions}</h2>
        </div>

      </section>

      {/* CHARTS */}
      <section className="analytics-charts">

        {/* CATEGORY DOUGHNUT CHART */}
        <div className="analytics-chart-card">

          <div className="analytics-chart-heading">
            <h2>Category-wise Expenses</h2>
            <p>Discover where your money is going.</p>
          </div>

          {categoryData.length === 0 ? (
            <div className="analytics-empty">
              No expense data available yet.
            </div>
          ) : (
            <>
              <div className="pie-chart-wrapper">
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="totalAmount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={105}
                      innerRadius={68}
                      paddingAngle={4}
                      cornerRadius={5}
                      stroke="none"
                    >
                      {categoryData.map((item, index) => (
                        <Cell
                          key={item.category}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}

                      <Label
                        content={(props) => (
                          <DoughnutCenterLabel
                            {...props}
                            formatCurrency={formatCurrency}
                            total={totalExpenses}
                          />
                        )}
                        position="center"
                      />
                    </Pie>

                    <Tooltip
                      content={
                        <CustomTooltip
                          formatCurrency={formatCurrency}
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="category-details">
                {categoryData.map((item, index) => (
                  <div
                    className="category-detail-row"
                    key={item.category}
                  >
                    <div className="category-detail-name">
                      <span
                        className="category-color-dot"
                        style={{
                          backgroundColor:
                            COLORS[index % COLORS.length],
                        }}
                      />

                      <span>{item.category}</span>
                    </div>

                    <div className="category-detail-value">
                      <strong>
                        {formatCurrency(item.totalAmount)}
                      </strong>

                      <span>
                        {Number(item.percentage || 0).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* MONTHLY BAR CHART */}
        <div className="analytics-chart-card">

          <div className="analytics-chart-heading">
            <div>
              <h2>Income vs Expenses</h2>
              <p>Compare your income and expenses over time.</p>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                marginTop: "14px",
              }}
            >
              <CalendarDays size={16} color="#087F6A" />

              <select
                value={trendRange}
                onChange={(e) => setTrendRange(e.target.value)}
                aria-label="Select chart date range"
                style={{
                  padding: "9px 12px",
                  border: "1px solid #D8E7E1",
                  borderRadius: "8px",
                  background: "#FFFFFF",
                  color: "#183B35",
                  fontSize: "12px",
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                <option value="3">Last 3 months</option>
                <option value="6">Last 6 months</option>
                <option value="12">Last 12 months</option>
                <option value="all">All time</option>
              </select>
            </div>
          </div>

          {filteredMonthlyData.length === 0 ? (
            <div className="analytics-empty">
              No monthly data available yet.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={350}>
              <BarChart
                data={filteredMonthlyData}
                margin={{
                  top: 15,
                  right: 12,
                  left: 5,
                  bottom: 10,
                }}
                barGap={8}
              >
                <CartesianGrid
                  strokeDasharray="4 4"
                  vertical={false}
                  stroke="#E5EFEA"
                />

                <XAxis
                  dataKey="monthLabel"
                  tick={{
                    fontSize: 11,
                    fill: "#668078",
                  }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={
                    filteredMonthlyData.length > 4 ? -25 : 0
                  }
                  textAnchor={
                    filteredMonthlyData.length > 4
                      ? "end"
                      : "middle"
                  }
                  height={filteredMonthlyData.length > 4 ? 65 : 35}
                />

                <YAxis
                  tickFormatter={formatAxisCurrency}
                  tick={{
                    fontSize: 11,
                    fill: "#668078",
                  }}
                  axisLine={false}
                  tickLine={false}
                  width={65}
                />

                <Tooltip
                  content={
                    <CustomTooltip
                      formatCurrency={formatCurrency}
                    />
                  }
                  cursor={{
                    fill: "rgba(8,127,106,0.05)",
                  }}
                />

                <Legend
                  verticalAlign="bottom"
                  height={35}
                  iconType="circle"
                  wrapperStyle={{
                    fontSize: "12px",
                    color: "#668078",
                  }}
                />

                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#087F6A"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />

                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill="#DC5555"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

      </section>

      {/* MONTHLY FINANCIAL SUMMARY */}
      <section className="analytics-table-card">

        <div className="analytics-chart-heading">
          <h2>Monthly Financial Summary</h2>
          <p>
            Detailed income, expenses and balance for each month.
          </p>
        </div>

        {filteredMonthlyData.length === 0 ? (
          <div className="analytics-empty">
            No financial records available.
          </div>
        ) : (
          <div className="analytics-table-wrapper">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Income</th>
                  <th>Expenses</th>
                  <th>Balance</th>
                  <th>Transactions</th>
                </tr>
              </thead>

              <tbody>
                {filteredMonthlyData.map((item, index) => (
                  <tr key={`${item.year}-${item.month}-${index}`}>
                    <td>{item.monthLabel}</td>

                    <td className="analytics-income">
                      {formatCurrency(item.income)}
                    </td>

                    <td className="analytics-expense">
                      {formatCurrency(item.expenses)}
                    </td>

                    <td
                      className={
                        item.balance >= 0
                          ? "analytics-income"
                          : "analytics-expense"
                      }
                    >
                      {formatCurrency(item.balance)}
                    </td>

                    <td>{item.totalTransactions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </section>

      {/* SMART FINANCIAL INSIGHTS */}
      <section
        className="analytics-table-card"
        style={{
          marginBottom: "25px",
          background: "linear-gradient(120deg, #FFFFFF, #F0F9F5)",
          borderColor: "#DCEBE4",
        }}
      >
        <div className="analytics-chart-heading">
          <h2>
            <Sparkles
              size={19}
              color="#087F6A"
              style={{
                verticalAlign: "middle",
                marginRight: "8px",
              }}
            />
            Your Financial Insights
          </h2>

          <p>
            A quick look at your overall financial performance.
          </p>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: "18px",
          }}
        >
          {/* SAVINGS RATE */}
          <div
            style={{
              background: "#FFFFFF",
              padding: "20px",
              borderRadius: "13px",
              border: "1px solid #DCEBE4",
            }}
          >
            <Target size={22} color="#087F6A" />

            <p
              style={{
                color: "#668078",
                fontSize: "12px",
                marginTop: "12px",
              }}
            >
              Savings Rate
            </p>

            <h2
              style={{
                color: "#087F6A",
                fontSize: "23px",
                marginTop: "6px",
              }}
            >
              {totalIncome > 0
                ? `${savingsRate.toFixed(1)}%`
                : "N/A"}
            </h2>

            <p
              style={{
                color: "#91A49D",
                fontSize: "11px",
                marginTop: "6px",
              }}
            >
              Based on income and expenses.
            </p>
          </div>

          {/* HIGHEST SPENDING */}
          <div
            style={{
              background: "#FFFFFF",
              padding: "20px",
              borderRadius: "13px",
              border: "1px solid #DCEBE4",
            }}
          >
            <TrendingDown size={22} color="#DC5555" />

            <p
              style={{
                color: "#668078",
                fontSize: "12px",
                marginTop: "12px",
              }}
            >
              Highest Spending
            </p>

            <h2
              style={{
                color: "#183B35",
                fontSize: "21px",
                marginTop: "6px",
              }}
            >
              {topCategory ? topCategory.category : "N/A"}
            </h2>

            <p
              style={{
                color: "#91A49D",
                fontSize: "11px",
                marginTop: "6px",
              }}
            >
              {topCategory
                ? `${topCategoryPercentage.toFixed(1)}% of expenses`
                : "No expense records yet."}
            </p>
          </div>

          {/* AVAILABLE BALANCE */}
          <div
            style={{
              background: "#FFFFFF",
              padding: "20px",
              borderRadius: "13px",
              border: "1px solid #DCEBE4",
            }}
          >
            <Wallet size={22} color="#087F6A" />

            <p
              style={{
                color: "#668078",
                fontSize: "12px",
                marginTop: "12px",
              }}
            >
              Available Balance
            </p>

            <h2
              style={{
                color: totalBalance >= 0 ? "#087F6A" : "#DC5555",
                fontSize: "21px",
                marginTop: "6px",
              }}
            >
              {formatCurrency(totalBalance)}
            </h2>

            <p
              style={{
                color: "#91A49D",
                fontSize: "11px",
                marginTop: "6px",
              }}
            >
              Total income minus total expenses.
            </p>
          </div>
        </div>
      </section>

      {/* HIGHEST SPENDING CATEGORY */}
      {topCategory && (
        <section className="top-category-card">
          <div>
            <span className="top-category-label">
              Highest Spending Category
            </span>

            <h2>{topCategory.category}</h2>

            <p>
              You spent the most on this category,
              accounting for {topCategoryPercentage.toFixed(1)}%
              of your expenses.
            </p>
          </div>

          <strong>
            {formatCurrency(topCategory.totalAmount)}
          </strong>
        </section>
      )}

    </div>
  );
}

export default Analytics;
