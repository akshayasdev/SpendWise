
import React, { useEffect, useState } from "react";
import {
  Plus,
  Wallet,
  TrendingUp,
  AlertTriangle,
  Pencil,
  Trash2,
} from "lucide-react";

import API from "../../services/api";
import "./Budgets.css";

const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function Budgets() {
  const today = new Date();

  const initialForm = {
    category: "",
    amount: "",
    month: String(today.getMonth() + 1),
    year: String(today.getFullYear()),
  };

  const [budgets, setBudgets] = useState([]);
  const [formData, setFormData] = useState({ ...initialForm });
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
    },
  });

  // FETCH BUDGETS AND CATEGORY SUGGESTIONS
  const fetchBudgets = async () => {
    try {
      setLoading(true);
      setError("");

      const [budgetResponse, transactionResponse] =
        await Promise.all([
          API.get("/budgets/summary", getConfig()),
          API.get("/transactions", getConfig()),
        ]);

      const budgetList = Array.isArray(budgetResponse.data)
        ? budgetResponse.data
        : budgetResponse.data.budgets || [];

      const transactionList = Array.isArray(transactionResponse.data)
        ? transactionResponse.data
        : transactionResponse.data.transactions || [];

      setBudgets(budgetList);

      const existingCategories = [
        ...budgetList.map((item) => item.category),
        ...transactionList.map((item) => item.category),
      ];

      const uniqueCategories = [
        ...new Set(
          existingCategories
            .filter(Boolean)
            .map((category) => category.trim())
        ),
      ].sort((a, b) => a.localeCompare(b));

      setCategories(uniqueCategories);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load budgets."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, []);

  // HANDLE FORM CHANGES
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // EDIT BUDGET
  const handleEdit = (budget) => {
    setEditingId(budget._id);
    setDeletingId(null);

    setFormData({
      category: budget.category,
      amount: String(budget.budgetAmount),
      month: String(budget.month),
      year: String(budget.year),
    });

    setError("");
    setSuccess("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // CANCEL EDITING
  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({ ...initialForm });
    setError("");
    setSuccess("");
  };

  // CREATE OR UPDATE BUDGET
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const category = formData.category.trim();

    if (!category) {
      setError("Please enter a category.");
      return;
    }

    if (Number(formData.amount) <= 0) {
      setError("Budget amount must be greater than zero.");
      return;
    }

    const budgetData = {
      category,
      amount: Number(formData.amount),
      month: Number(formData.month),
      year: Number(formData.year),
    };

    try {
      setSaving(true);

      if (editingId) {
        await API.put(
          `/budgets/${editingId}`,
          budgetData,
          getConfig()
        );

        setSuccess("Budget updated successfully!");
        setEditingId(null);
      } else {
        await API.post(
          "/budgets",
          budgetData,
          getConfig()
        );

        setSuccess("Budget created successfully!");
      }

      setFormData({ ...initialForm });

      await fetchBudgets();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save budget. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE BUDGET
  const handleDelete = async (id) => {
    try {
      setDeleting(true);
      setError("");
      setSuccess("");

      await API.delete(
        `/budgets/${id}`,
        getConfig()
      );

      setDeletingId(null);
      setSuccess("Budget deleted successfully!");

      await fetchBudgets();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete budget. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  };

  // FORMAT CURRENCY
  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));

  // PROGRESS BAR COLOR
  const getProgressClass = (percentage) => {
    if (percentage >= 100) {
      return "budget-progress-danger";
    }

    if (percentage >= 80) {
      return "budget-progress-warning";
    }

    return "budget-progress-normal";
  };

  // BUDGET STATUS COLOR
  const getStatusClass = (status) => {
    if (status === "Exceeded") {
      return "budget-status-exceeded";
    }

    if (status === "Fully Used") {
      return "budget-status-full";
    }

    return "budget-status-normal";
  };

  // SUMMARY CALCULATIONS
  const totalBudget = budgets.reduce(
    (sum, budget) =>
      sum + Number(budget.budgetAmount || 0),
    0
  );

  const totalSpent = budgets.reduce(
    (sum, budget) =>
      sum + Number(budget.spent || 0),
    0
  );

  const totalRemaining = totalBudget - totalSpent;

  return (
    <div className="budgets-container">

      {/* PAGE HEADER */}
      <div className="budgets-header">
        <div>
          <h1>Budget Management</h1>
          <p>
            Plan your spending and stay within your limits.
          </p>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <section className="budget-summary-cards">

        <div className="budget-summary-card">
          <div className="budget-summary-icon">
            <Wallet size={23} />
          </div>

          <p>Total Budget</p>
          <h2>{formatCurrency(totalBudget)}</h2>
        </div>

        <div className="budget-summary-card">
          <div className="budget-summary-icon spent-icon">
            <TrendingUp size={23} />
          </div>

          <p>Total Spent</p>
          <h2>{formatCurrency(totalSpent)}</h2>
        </div>

        <div className="budget-summary-card">
          <div className="budget-summary-icon remaining-icon">
            <AlertTriangle size={23} />
          </div>

          <p>Remaining Budget</p>
          <h2>{formatCurrency(totalRemaining)}</h2>
        </div>

      </section>

      {/* CREATE / EDIT BUDGET FORM */}
      <section className="budget-form-card">

        <h2>
          {editingId
            ? "Edit Monthly Budget"
            : "Create Monthly Budget"}
        </h2>

        <p className="budget-subtitle">
          {editingId
            ? "Update your monthly spending limit."
            : "Create a budget using any category you want."}
        </p>

        {success && (
          <p className="budget-success">{success}</p>
        )}

        {error && (
          <p className="budget-error">{error}</p>
        )}

        <form onSubmit={handleSubmit}>

          <div className="budget-form-grid">

            {/* CATEGORY */}
            <div className="budget-form-group">
              <label>Category</label>

              <input
                type="text"
                name="category"
                list="budget-category-suggestions"
                placeholder="Enter or select category"
                value={formData.category}
                onChange={handleChange}
                autoComplete="off"
                required
              />

              <datalist id="budget-category-suggestions">
                {categories.map((category) => (
                  <option
                    key={category}
                    value={category}
                  />
                ))}
              </datalist>
            </div>

            {/* AMOUNT */}
            <div className="budget-form-group">
              <label>Monthly Limit (₹)</label>

              <input
                type="number"
                name="amount"
                placeholder="Enter budget amount"
                value={formData.amount}
                onChange={handleChange}
                min="0.01"
                step="0.01"
                required
              />
            </div>

            {/* MONTH */}
            <div className="budget-form-group">
              <label>Month</label>

              <select
                name="month"
                value={formData.month}
                onChange={handleChange}
                required
              >
                {monthNames.map((month, index) => (
                  <option key={month} value={index + 1}>
                    {month}
                  </option>
                ))}
              </select>
            </div>

            {/* YEAR */}
            <div className="budget-form-group">
              <label>Year</label>

              <input
                type="number"
                name="year"
                value={formData.year}
                onChange={handleChange}
                min="2020"
                max="2100"
                required
              />
            </div>

          </div>

          <div className="budget-form-actions">

            <button
              type="submit"
              className="create-budget-btn"
              disabled={saving}
            >
              <Plus size={18} />

              {saving
                ? "Saving..."
                : editingId
                ? "Update Budget"
                : "Create Budget"}
            </button>

            {editingId && (
              <button
                type="button"
                className="cancel-budget-btn"
                onClick={handleCancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
            )}

          </div>

        </form>
      </section>

      {/* BUDGET LIST */}
      <section className="budget-list-section">

        <div className="budget-list-header">
          <h2>Your Budgets</h2>
          <span>{budgets.length} Budgets</span>
        </div>

        {loading ? (
          <p className="budget-empty">
            Loading budgets...
          </p>
        ) : budgets.length === 0 ? (
          <div className="budget-empty">
            <Wallet size={40} />
            <h3>No budgets created yet</h3>
            <p>
              Create your first monthly category budget above.
            </p>
          </div>
        ) : (
          <div className="budget-list">

            {budgets.map((budget) => {
              const percentage = Math.max(
                0,
                Number(budget.percentageUsed || 0)
              );

              const progressWidth = Math.min(
                percentage,
                100
              );

              return (
                <div
                  className="budget-card"
                  key={budget._id}
                >

                  <div className="budget-card-header">
                    <div>
                      <h3>{budget.category}</h3>

                      <p>
                        {monthNames[budget.month - 1]}{" "}
                        {budget.year}
                      </p>
                    </div>

                    <span
                      className={getStatusClass(budget.status)}
                    >
                      {budget.status}
                    </span>
                  </div>

                  <div className="budget-amount-details">
                    <strong>
                      {formatCurrency(budget.spent)}
                    </strong>

                    <span>
                      of {formatCurrency(budget.budgetAmount)}
                    </span>
                  </div>

                  <div className="budget-progress-track">
                    <div
                      className={`budget-progress-fill ${getProgressClass(
                        percentage
                      )}`}
                      style={{
                        width: `${progressWidth}%`,
                      }}
                    />
                  </div>

                  <div className="budget-card-footer">
                    <span>
                      {percentage.toFixed(2)}% used
                    </span>

                    <span>
                      {formatCurrency(budget.remaining)} remaining
                    </span>
                  </div>

                  {/* EDIT AND DELETE */}
                  <div className="budget-card-actions">

                    <button
                      type="button"
                      className="edit-budget-btn"
                      onClick={() => handleEdit(budget)}
                    >
                      <Pencil size={15} />
                      Edit Budget
                    </button>

                    <button
                      type="button"
                      className="delete-budget-btn"
                      onClick={() => {
                        setDeletingId(budget._id);
                        setEditingId(null);
                        setError("");
                        setSuccess("");
                      }}
                    >
                      <Trash2 size={15} />
                      Delete Budget
                    </button>

                  </div>

                  {/* DELETE CONFIRMATION */}
                  {deletingId === budget._id && (
                    <div className="budget-delete-confirmation">

                      <p>
                        Are you sure you want to delete this budget?
                      </p>

                      <button
                        type="button"
                        className="confirm-budget-delete"
                        disabled={deleting}
                        onClick={() => handleDelete(budget._id)}
                      >
                        {deleting
                          ? "Deleting..."
                          : "Yes, Delete"}
                      </button>

                      <button
                        type="button"
                        className="cancel-budget-delete"
                        disabled={deleting}
                        onClick={() => setDeletingId(null)}
                      >
                        Cancel
                      </button>

                    </div>
                  )}

                </div>
              );
            })}

          </div>
        )}

      </section>

    </div>
  );
}

export default Budgets;
