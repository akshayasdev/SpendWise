
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Save,
  RefreshCw,
} from "lucide-react";

import API from "../../services/api";
import "./Transactions.css";

function Transactions() {
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const [editForm, setEditForm] = useState({
    type: "expense",
    amount: "",
    category: "",
    paymentMethod: "UPI",
    date: "",
    description: "",
  });

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
    },
  });

  // ===================================
  // FETCH TRANSACTIONS
  // ===================================

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get(
        "/transactions",
        getConfig()
      );

      const transactionList = Array.isArray(response.data)
        ? response.data
        : response.data.transactions || [];

      setTransactions(transactionList);

      const existingCategories = transactionList
        .map((item) => item.category)
        .filter(Boolean)
        .map((category) => category.trim());

      setCategories(
        [...new Set(existingCategories)].sort((a, b) =>
          a.localeCompare(b)
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load transactions."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // ===================================
  // FORMAT CURRENCY AND DATE
  // ===================================

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // ===================================
  // SEARCH AND FILTER
  // ===================================

  const filteredTransactions = transactions.filter((item) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      String(item.category || "").toLowerCase().includes(search) ||
      String(item.description || "").toLowerCase().includes(search) ||
      String(item.paymentMethod || "").toLowerCase().includes(search);

    const matchesType =
      typeFilter === "all" || item.type === typeFilter;

    const matchesCategory =
      categoryFilter === "all" ||
      item.category === categoryFilter;

    return matchesSearch && matchesType && matchesCategory;
  });

  // ===================================
  // EDIT TRANSACTION
  // ===================================

  const handleEdit = (transaction) => {
    setEditingId(transaction._id);

    setEditForm({
      type: transaction.type || "expense",
      amount: transaction.amount || "",
      category: transaction.category || "",
      paymentMethod: transaction.paymentMethod || "UPI",
      date: transaction.date
        ? new Date(transaction.date).toISOString().split("T")[0]
        : "",
      description: transaction.description || "",
    });

    setError("");
    setSuccess("");
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!editForm.category.trim()) {
      setError("Please enter a category.");
      return;
    }

    if (Number(editForm.amount) <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await API.put(
        `/transactions/${editingId}`,
        {
          ...editForm,
          amount: Number(editForm.amount),
          category: editForm.category.trim(),
        },
        getConfig()
      );

      setSuccess("Transaction updated successfully!");
      setEditingId(null);

      await fetchTransactions();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update transaction."
      );
    } finally {
      setSaving(false);
    }
  };

  // ===================================
  // DELETE TRANSACTION
  // ===================================

  const handleDelete = async (id) => {
    try {
      setError("");
      await API.delete(
        `/transactions/${id}`,
        getConfig()
      );

      setDeletingId(null);
      setSuccess("Transaction deleted successfully!");

      await fetchTransactions();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete transaction."
      );
    }
  };

  // ===================================
  // SUMMARY
  // ===================================

  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

  const totalExpenses = transactions
    .filter((item) => item.type === "expense")
    .reduce(
      (total, item) => total + Number(item.amount || 0),
      0
    );

  // ===================================
  // LOADING SCREEN
  // ===================================

  if (loading) {
    return (
      <div className="transactions-container">
        <p>Loading transactions...</p>
      </div>
    );
  }

  // ===================================
  // MAIN PAGE
  // ===================================

  return (
    <div className="transactions-container">

      {/* HEADER */}

      <div className="transactions-header">
        <div>
          <h1>Transactions</h1>
          <p>Manage your income and expenses.</p>
        </div>

        <div className="transactions-header-actions">
          <button
            className="transaction-refresh-btn"
            onClick={fetchTransactions}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            className="add-transaction-btn"
            onClick={() => navigate("/transactions/add")}
          >
            <Plus size={18} />
            Add Transaction
          </button>
        </div>
      </div>

      {/* MESSAGES */}

      {error && (
        <div className="transaction-error">
          {error}
        </div>
      )}

      {success && (
        <div className="transaction-success">
          {success}
        </div>
      )}

      {/* SUMMARY CARDS */}

      <section className="transaction-summary">

        <div className="transaction-summary-card">
          <span>Total Income</span>
          <h2 className="income-text">
            {formatCurrency(totalIncome)}
          </h2>
        </div>

        <div className="transaction-summary-card">
          <span>Total Expenses</span>
          <h2 className="expense-text">
            {formatCurrency(totalExpenses)}
          </h2>
        </div>

        <div className="transaction-summary-card">
          <span>Net Balance</span>
          <h2>
            {formatCurrency(totalIncome - totalExpenses)}
          </h2>
        </div>

      </section>

      {/* SEARCH AND FILTERS */}

      <section className="transaction-filter-section">

        <div className="transaction-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search category, description or payment method..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="all">All Types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="all">All Categories</option>

          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

      </section>

      {/* TRANSACTION TABLE */}

      <section className="transaction-table-card">

        <div className="transaction-table-heading">
          <h2>Transaction History</h2>
          <span>{filteredTransactions.length} records</span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="transactions-empty">
            <h3>No transactions found</h3>
            <p>
              Add a transaction or change your search filters.
            </p>
          </div>
        ) : (
          <div className="transaction-table-wrapper">

            <table className="transaction-table">

              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Payment Method</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredTransactions.map((item) => (
                  <tr key={item._id}>

                    <td>{formatDate(item.date)}</td>

                    <td>
                      <strong>{item.category}</strong>
                    </td>

                    <td>{item.description || "-"}</td>

                    <td>{item.paymentMethod || "-"}</td>

                    <td>
                      <span
                        className={
                          item.type === "income"
                            ? "transaction-type income-badge"
                            : "transaction-type expense-badge"
                        }
                      >
                        {item.type}
                      </span>
                    </td>

                    <td
                      className={
                        item.type === "income"
                          ? "income-text"
                          : "expense-text"
                      }
                    >
                      {item.type === "income" ? "+" : "-"}
                      {formatCurrency(item.amount)}
                    </td>

                    <td>
                      <div className="transaction-action-buttons">

                        <button
                          className="edit-transaction-btn"
                          title="Edit transaction"
                          onClick={() => handleEdit(item)}
                        >
                          <Edit size={16} />
                        </button>

                        <button
                          className="delete-transaction-btn"
                          title="Delete transaction"
                          onClick={() => setDeletingId(item._id)}
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

      </section>

      {/* EDIT TRANSACTION MODAL */}

      {editingId && (
        <div className="edit-transaction-overlay">

          <div className="edit-transaction-modal">

            <div className="edit-transaction-heading">
              <h2>Edit Transaction</h2>

              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="close-edit-btn"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdate}>

              <div className="add-form-group">
                <label>Transaction Type</label>

                <select
                  name="type"
                  value={editForm.type}
                  onChange={handleEditChange}
                  required
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>

              <div className="add-form-group">
                <label>Amount (₹)</label>

                <input
                  type="number"
                  name="amount"
                  value={editForm.amount}
                  onChange={handleEditChange}
                  min="0.01"
                  step="0.01"
                  required
                />
              </div>

              {/* CUSTOM CATEGORY INPUT */}

              <div className="add-form-group">
                <label>Category</label>

                <input
                  type="text"
                  name="category"
                  list="edit-category-suggestions"
                  value={editForm.category}
                  onChange={handleEditChange}
                  placeholder="Enter or select a category"
                  required
                />

                <datalist id="edit-category-suggestions">
                  {categories.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>

                <small>
                  Enter any category or choose an existing suggestion.
                </small>
              </div>

              <div className="add-form-group">
                <label>Payment Method</label>

                <select
                  name="paymentMethod"
                  value={editForm.paymentMethod}
                  onChange={handleEditChange}
                  required
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>

              <div className="add-form-group">
                <label>Date</label>

                <input
                  type="date"
                  name="date"
                  value={editForm.date}
                  onChange={handleEditChange}
                  required
                />
              </div>

              <div className="add-form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  value={editForm.description}
                  onChange={handleEditChange}
                  placeholder="Enter description"
                  rows="3"
                />
              </div>

              <div className="edit-transaction-actions">

                <button
                  type="submit"
                  className="save-edit-btn"
                  disabled={saving}
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  className="cancel-edit-btn"
                  onClick={() => setEditingId(null)}
                >
                  Cancel
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION */}

      {deletingId && (
        <div className="edit-transaction-overlay">

          <div className="delete-confirmation-modal">

            <h2>Delete Transaction?</h2>

            <p>
              Are you sure you want to delete this transaction?
              This action cannot be undone.
            </p>

            <div className="delete-confirmation-actions">

              <button
                className="confirm-delete-btn"
                onClick={() => handleDelete(deletingId)}
              >
                Delete
              </button>

              <button
                className="cancel-edit-btn"
                onClick={() => setDeletingId(null)}
              >
                Cancel
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default Transactions;
