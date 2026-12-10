
import React, { useState, useRef, useEffect } from "react";
import {
  Bot,
  Send,
  Sparkles,
  UserRound,
  RotateCcw,
  Wallet,
  TrendingUp,
  PiggyBank,
  Target,
} from "lucide-react";

import API from "../../services/api";
import "./AIAssistant.css";

// SUGGESTED QUESTIONS
const suggestions = [
  "How much did I spend this month?",
  "How much did I spend on Shopping?",
  "Show my Electronics transactions",
  "Compare this month with last month",
  "Am I exceeding my budget?",
  "How much have I saved?",
];

// AUTHENTICATION
const authConfig = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
  },
});

// CURRENCY FORMAT
const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

// NORMALIZE TEXT
const normalizeText = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

// TRANSACTION TYPE
const normalizeType = (type) =>
  String(type || "").trim().toLowerCase();

// DATE RANGE
const getDateRange = (message) => {
  const now = new Date();

  if (
    message.includes("last month") ||
    message.includes("previous month")
  ) {
    const date = new Date(
      now.getFullYear(),
      now.getMonth() - 1,
      1
    );

    return {
      month: date.getMonth(),
      year: date.getFullYear(),
      label: "last month",
    };
  }

  if (
    message.includes("all time") ||
    message.includes("overall") ||
    message.includes("ever")
  ) {
    return {
      allTime: true,
      label: "all recorded time",
    };
  }

  if (message.includes("this year")) {
    return {
      yearOnly: now.getFullYear(),
      label: "this year",
    };
  }

  return {
    month: now.getMonth(),
    year: now.getFullYear(),
    label: "this month",
  };
};

// FILTER TRANSACTIONS BY DATE
const getTransactionsForPeriod = (transactions, period) => {
  return transactions.filter((transaction) => {
    const date = new Date(transaction.date);

    if (Number.isNaN(date.getTime())) return false;

    if (period.allTime) return true;

    if (period.yearOnly) {
      return date.getFullYear() === period.yearOnly;
    }

    return (
      date.getMonth() === period.month &&
      date.getFullYear() === period.year
    );
  });
};

// FINANCIAL CALCULATIONS
const calculateFinancialData = (data, message) => {
  const period = getDateRange(message);

  const transactions = getTransactionsForPeriod(
    data.transactions,
    period
  );

  const expenses = transactions.filter(
    (item) => normalizeType(item.type) === "expense"
  );

  const income = transactions.filter(
    (item) => normalizeType(item.type) === "income"
  );

  const totalExpenses = expenses.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const totalIncome = income.reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0
  );

  const categoryTotals = {};

  expenses.forEach((item) => {
    const category = item.category || "Other";

    categoryTotals[category] =
      (categoryTotals[category] || 0) +
      (Number(item.amount) || 0);
  });

  const sortedCategories = Object.entries(categoryTotals).sort(
    (a, b) => b[1] - a[1]
  );

  const currentDate = new Date();

  const budgets = data.budgets.filter(
    (budget) =>
      Number(budget.month) === currentDate.getMonth() + 1 &&
      Number(budget.year) === currentDate.getFullYear()
  );

  const totalSaved = data.goals.reduce(
    (sum, goal) => sum + (Number(goal.savedAmount) || 0),
    0
  );

  const totalTarget = data.goals.reduce(
    (sum, goal) => sum + (Number(goal.targetAmount) || 0),
    0
  );

  const completedGoals = data.goals.filter(
    (goal) => normalizeType(goal.status) === "completed"
  );

  return {
    period,
    transactions,
    expenses,
    income,
    totalExpenses,
    totalIncome,
    balance: totalIncome - totalExpenses,
    sortedCategories,
    budgets,
    totalSaved,
    totalTarget,
    remainingGoalAmount: Math.max(0, totalTarget - totalSaved),
    completedGoals,
  };
};

// FIND MATCHING CATEGORY
const findCategory = (message, data) => {
  const categories = [
    ...new Set([
      ...data.transactions.map((item) => item.category),
      ...data.budgets.map((item) => item.category),
    ].filter(Boolean)),
  ];

  return categories
    .sort((a, b) => b.length - a.length)
    .find((category) =>
      normalizeText(message).includes(normalizeText(category))
    );
};

// FORMAT DATE
const formatTransactionDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// CHATBOT RESPONSE ENGINE
const getFinancialReply = (message, data) => {
  const text = message.toLowerCase().trim();

  if (!data.loaded) {
    return "Your financial records are still loading. Please wait a moment and try again.";
  }

  if (data.error) {
    return "I couldn't access your financial records. Please refresh the page and try again.";
  }

  const result = calculateFinancialData(data, text);
  const current = calculateFinancialData(data, "this month");
  const previous = calculateFinancialData(data, "last month");

  const periodLabel = result.period.label;
  const category = findCategory(text, data);

  // 1. MONTHLY COMPARISON
  if (
    text.includes("compare") ||
    text.includes("comparison") ||
    text.includes("versus") ||
    /\bvs\b/.test(text) ||
    text.includes("last month") ||
    text.includes("previous month")
  ) {
    const difference =
      current.totalExpenses - previous.totalExpenses;

    const percentage =
      previous.totalExpenses > 0
        ? (difference / previous.totalExpenses) * 100
        : null;

    return `MONTHLY EXPENSE COMPARISON

This Month:
• Expenses: ${formatCurrency(current.totalExpenses)}
• Income: ${formatCurrency(current.totalIncome)}

Last Month:
• Expenses: ${formatCurrency(previous.totalExpenses)}
• Income: ${formatCurrency(previous.totalIncome)}

Comparison:
${
  difference > 0
    ? `Expenses increased by ${formatCurrency(difference)}.`
    : difference < 0
      ? `Expenses decreased by ${formatCurrency(Math.abs(difference))}.`
      : "Expenses are unchanged."
}

${
  percentage === null
    ? "No previous-month expense total is available for percentage comparison."
    : `Percentage change: ${Math.abs(percentage).toFixed(1)}% ${difference > 0 ? "increase" : difference < 0 ? "decrease" : "change"}.`
}`;
  }

  // 2. INDIVIDUAL CATEGORY TRANSACTIONS
  const wantsTransactionList =
    /\b(show|list|details|transactions|history)\b/.test(text);

  if (category && wantsTransactionList) {
    const matchingTransactions = result.expenses.filter(
      (item) =>
        normalizeText(item.category) === normalizeText(category)
    );

    if (matchingTransactions.length === 0) {
      return `No ${category} expense transactions were found for ${periodLabel}.`;
    }

    const details = matchingTransactions.map((item, index) => {
      return `${index + 1}. ${formatTransactionDate(item.date)}
   Amount: ${formatCurrency(item.amount)}
   Description: ${item.description || "Not provided"}`;
    });

    const total = matchingTransactions.reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0
    );

    return `YOUR ${category.toUpperCase()} TRANSACTIONS

Period: ${periodLabel}

${details.join("\n\n")}

Total transactions: ${matchingTransactions.length}
Total spent: ${formatCurrency(total)}`;
  }

  // 3. CATEGORY-SPECIFIC SPENDING
  if (
    category &&
    (
      text.includes("spend") ||
      text.includes("spent") ||
      text.includes("expense") ||
      text.includes("amount") ||
      text.includes("how much") ||
      text.includes("cost")
    )
  ) {
    const matchingTransactions = result.expenses.filter(
      (item) =>
        normalizeText(item.category) === normalizeText(category)
    );

    const total = matchingTransactions.reduce(
      (sum, item) => sum + (Number(item.amount) || 0),
      0
    );

    return `YOUR ${category.toUpperCase()} SPENDING

Period: ${periodLabel}

• Category: ${category}
• Total spent: ${formatCurrency(total)}
• Transactions: ${matchingTransactions.length}

${
  matchingTransactions.length
    ? `You have recorded ${matchingTransactions.length} expense transaction(s) in this category.`
    : "No expense transactions were recorded in this category during this period."
}`;
  }

  // 4. SAVINGS GOAL PROGRESS
  if (
    text.includes("savings goal") ||
    text.includes("saving goal") ||
    text.includes("goal progress") ||
    text.includes("goal")
  ) {
    if (result.totalTarget === 0) {
      return "You haven't created a savings goal yet. Visit Savings Goals to create your first goal.";
    }

    const percentage =
      (result.totalSaved / result.totalTarget) * 100;

    const goalDetails = data.goals.map((goal) => {
      const saved = Number(goal.savedAmount) || 0;
      const target = Number(goal.targetAmount) || 0;

      return `• ${goal.name}
  Target: ${formatCurrency(target)}
  Saved: ${formatCurrency(saved)}
  Remaining: ${formatCurrency(Math.max(0, target - saved))}`;
    });

    return `YOUR SAVINGS GOALS

Total target: ${formatCurrency(result.totalTarget)}
Total saved: ${formatCurrency(result.totalSaved)}
Remaining: ${formatCurrency(result.remainingGoalAmount)}
Overall progress: ${percentage.toFixed(1)}%

${goalDetails.join("\n\n")}`;
  }

  // 5. SAVED AMOUNT
  if (
    (text.includes("how much") || text.includes("total")) &&
    (text.includes("saved") || text.includes("saving"))
  ) {
    return `YOUR RECORDED SAVINGS

• Total saved: ${formatCurrency(result.totalSaved)}
• Total target: ${formatCurrency(result.totalTarget)}
• Remaining target: ${formatCurrency(result.remainingGoalAmount)}

These figures come from your Savings Goals records, not your live bank balance.`;
  }

  // 6. BUDGET ANALYSIS
  if (
    text.includes("budget") ||
    text.includes("overspend") ||
    text.includes("over spend") ||
    text.includes("exceed")
  ) {
    const budgets = category
      ? result.budgets.filter(
          (item) =>
            normalizeText(item.category) === normalizeText(category)
        )
      : result.budgets;

    if (budgets.length === 0) {
      return category
        ? `No ${category} budget was found for the current month.`
        : "You don't have any budgets for the current month. Visit the Budgets page to create one.";
    }

    const details = budgets.map((budget) => {
      const limit = Number(budget.budgetAmount) || 0;
      const spent = Number(budget.spent) || 0;
      const remaining = limit - spent;
      const percentage = limit > 0 ? (spent / limit) * 100 : 0;

      const status =
        percentage > 100
          ? "EXCEEDED"
          : percentage >= 80
            ? "NEAR LIMIT"
            : "WITHIN BUDGET";

      return `• ${budget.category}
  Budget: ${formatCurrency(limit)}
  Spent: ${formatCurrency(spent)}
  Usage: ${percentage.toFixed(1)}%
  Status: ${status}
  ${
    remaining < 0
      ? `Over budget by ${formatCurrency(Math.abs(remaining))}`
      : `Remaining: ${formatCurrency(remaining)}`
  }`;
    });

    const exceededCount = budgets.filter(
      (budget) =>
        Number(budget.spent) > Number(budget.budgetAmount)
    ).length;

    return `YOUR BUDGET ANALYSIS

${details.join("\n\n")}

${exceededCount} of ${budgets.length} budget(s) have exceeded their limits.`;
  }

  // 7. HIGHEST SPENDING CATEGORY
  if (
    text.includes("highest") ||
    text.includes("most spending") ||
    text.includes("top category") ||
    text.includes("which category") ||
    text.includes("where do i spend")
  ) {
    if (result.sortedCategories.length === 0) {
      return `No expense transactions were found for ${periodLabel}.`;
    }

    const [topCategory, topAmount] = result.sortedCategories[0];

    return `YOUR SPENDING CATEGORIES

Highest spending category: ${topCategory}
Amount spent: ${formatCurrency(topAmount)}

Category breakdown:

${result.sortedCategories
  .map(([name, amount]) => `• ${name}: ${formatCurrency(amount)}`)
  .join("\n")}`;
  }

  // 8. REMAINING BALANCE
  if (
    text.includes("remaining balance") ||
    text.includes("balance") ||
    text.includes("left after")
  ) {
    return `YOUR FINANCIAL BALANCE

Period: ${periodLabel}

• Income: ${formatCurrency(result.totalIncome)}
• Expenses: ${formatCurrency(result.totalExpenses)}
• Difference: ${formatCurrency(result.balance)}

${
  result.balance < 0
    ? "Your recorded expenses are higher than your recorded income."
    : "Your recorded income is higher than your recorded expenses."
}

This is calculated from transactions, not your live bank balance.`;
  }

  // 9. INCOME
  if (
    text.includes("income") ||
    text.includes("earned") ||
    text.includes("salary")
  ) {
    return `YOUR RECORDED INCOME

Period: ${periodLabel}

• Total income: ${formatCurrency(result.totalIncome)}
• Income transactions: ${result.income.length}`;
  }

  // 10. GENERAL EXPENSES
  if (
    text.includes("expense") ||
    text.includes("spent") ||
    text.includes("spend") ||
    text.includes("purchase")
  ) {
    return `YOUR EXPENSE SUMMARY

Period: ${periodLabel}

• Total expenses: ${formatCurrency(result.totalExpenses)}
• Expense transactions: ${result.expenses.length}
• Recorded income: ${formatCurrency(result.totalIncome)}

${
  result.sortedCategories[0]
    ? `Highest category: ${result.sortedCategories[0][0]} (${formatCurrency(result.sortedCategories[0][1])})`
    : "No expense categories available."
}`;
  }

  // 11. SAVING ADVICE
  if (text.includes("save") || text.includes("saving")) {
    return `SAVING SUGGESTIONS

1. Set a realistic monthly savings target.
2. Save a fixed amount when you receive income.
3. Review your highest spending categories.
4. Check your budget limits regularly.
5. Track progress through Savings Goals.

Your recorded savings goal contributions are ${formatCurrency(result.totalSaved)}.`;
  }

  // 12. GENERAL SUMMARY
  if (
    text.includes("summary") ||
    text.includes("financial") ||
    text.includes("my money")
  ) {
    return `YOUR FINANCIAL SUMMARY

Period: ${periodLabel}

• Income: ${formatCurrency(result.totalIncome)}
• Expenses: ${formatCurrency(result.totalExpenses)}
• Difference: ${formatCurrency(result.balance)}
• Savings contributions: ${formatCurrency(result.totalSaved)}
• Transactions: ${result.transactions.length}`;
  }

  // 13. UNKNOWN QUESTION
  return `I couldn't identify exactly what financial information you need.

Try asking:

• How much did I spend on Shopping?
• Show my Electronics transactions.
• Compare this month with last month.
• Which category has the highest expenses?
• Am I exceeding my budget?
• Show my savings goal progress.

I'll calculate answers using your recorded TallyTeal data.`;
};

// MAIN COMPONENT
function AIAssistant() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! 👋 Welcome to TallyTeal AI.\n\nI can analyse your recorded transactions, budgets and savings goals. Ask me about your spending, income or savings!",
    },
  ]);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const [financialData, setFinancialData] = useState({
    transactions: [],
    budgets: [],
    goals: [],
    loaded: false,
    error: false,
  });

  const messagesEndRef = useRef(null);

  // FETCH FINANCIAL DATA
  const fetchFinancialData = async () => {
    try {
      setFinancialData((previous) => ({
        ...previous,
        loaded: false,
        error: false,
      }));

      const config = authConfig();

      const [
        transactionResponse,
        budgetResponse,
        goalResponse,
      ] = await Promise.all([
        API.get("/transactions", config),
        API.get("/budgets/summary", config),
        API.get("/savings-goals", config),
      ]);

      const transactionList = Array.isArray(transactionResponse.data)
        ? transactionResponse.data
        : transactionResponse.data.transactions || [];

      const budgetList = Array.isArray(budgetResponse.data)
        ? budgetResponse.data
        : budgetResponse.data.budgets || [];

      const goalList = goalResponse.data.goals || [];

      setFinancialData({
        transactions: transactionList,
        budgets: budgetList,
        goals: goalList,
        loaded: true,
        error: false,
      });
    } catch (error) {
      console.error("Financial data loading error:", error);

      setFinancialData((previous) => ({
        ...previous,
        loaded: true,
        error: true,
      }));
    }
  };

  useEffect(() => {
    fetchFinancialData();
  }, []);

  // AUTO SCROLL
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, sending]);

  // SEND MESSAGE
  const sendMessage = (value = input) => {
    const message = value.trim();

    if (!message || sending) return;

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: message,
      },
    ]);

    setInput("");
    setSending(true);

    window.setTimeout(() => {
      const reply = getFinancialReply(message, financialData);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: reply,
        },
      ]);

      setSending(false);
    }, 350);
  };

  // RESET CHAT
  const resetChat = () => {
    setMessages([
      {
        role: "assistant",
        content:
          "Hello again! 👋 Ask me anything about your transactions, budgets or savings goals.",
      },
    ]);

    setInput("");
  };

  return (
    <div className="ai-assistant-page">
      <div className="ai-assistant-header">
        <div className="ai-assistant-title">
          <div className="ai-assistant-icon">
            <Bot size={25} />
          </div>

          <div>
            <h1>TallyTeal AI Assistant</h1>
            <p>Your personal finance companion.</p>
          </div>
        </div>

        <span className="ai-demo-badge">
          <Sparkles size={14} />
          Smart Offline Assistant
        </span>
      </div>

      <div className="ai-chat-card">
        <div className="ai-chat-topbar">
          <div className="ai-chat-status">
            <span className="ai-status-dot"></span>
            TallyTeal Assistant

            <small>
              {financialData.error
                ? "Data unavailable"
                : financialData.loaded
                  ? "Financial data connected"
                  : "Loading your financial data..."}
            </small>
          </div>

          <button
            className="ai-reset-btn"
            onClick={resetChat}
            title="Start a new conversation"
          >
            <RotateCcw size={16} />
            New chat
          </button>
        </div>

        <div className="ai-chat-messages">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`ai-message ${
                message.role === "user"
                  ? "ai-user-message"
                  : "ai-bot-message"
              }`}
            >
              <div className="ai-message-avatar">
                {message.role === "user" ? (
                  <UserRound size={18} />
                ) : (
                  <Bot size={18} />
                )}
              </div>

              <div className="ai-message-content">
                <span className="ai-message-name">
                  {message.role === "user"
                    ? "You"
                    : "TallyTeal AI"}
                </span>

                <p>{message.content}</p>
              </div>
            </div>
          ))}

          {sending && (
            <div className="ai-message ai-bot-message">
              <div className="ai-message-avatar">
                <Bot size={18} />
              </div>

              <div className="ai-typing">
                Analysing your financial records...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="ai-suggestions">
          <p>Try asking</p>

          <div className="ai-suggestion-list">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                onClick={() => sendMessage(suggestion)}
                disabled={sending}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>

        <form
          className="ai-chat-input-area"
          onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
          }}
        >
          <input
            type="text"
            placeholder="Ask about your income, expenses or budgets..."
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />

          <button
            type="submit"
            disabled={!input.trim() || sending}
            aria-label="Send message"
          >
            <Send size={19} />
          </button>
        </form>

        <p className="ai-demo-disclaimer">
          Smart offline mode: answers are calculated from your
          recorded TallyTeal financial data. This is not a
          generative AI model.
        </p>
      </div>

      <div className="ai-feature-cards">
        <div>
          <Wallet size={23} />
          <h3>Budget Analysis</h3>
          <p>Check your budget usage and spending limits.</p>
        </div>

        <div>
          <TrendingUp size={23} />
          <h3>Expense Analysis</h3>
          <p>Find your highest spending categories.</p>
        </div>

        <div>
          <PiggyBank size={23} />
          <h3>Savings Tracker</h3>
          <p>Check your recorded savings contributions.</p>
        </div>

        <div>
          <Target size={23} />
          <h3>Financial Goals</h3>
          <p>Track your savings targets and progress.</p>
        </div>
      </div>
    </div>
  );
}

export default AIAssistant;
