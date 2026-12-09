
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusCircle, X } from "lucide-react";
import API from "../../services/api";
import "./AddTransaction.css";

const incomeCategories = [
  "Salary",
  "Freelance",
  "Business",
  "Investments",
  "Interest",
  "Other Income",
];

const expenseCategories = [
  "Food",
  "Groceries",
  "Shopping",
  "Transport",
  "Rent",
  "Bills",
  "Healthcare",
  "Education",
  "Entertainment",
  "Travel",
  "Subscriptions",
  "Personal Care",
  "Other Expense",
];

function AddTransaction() {
  const navigate = useNavigate();

  const [existingCategories, setExistingCategories] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    type: "expense",
    amount: "",
    category: "",
    paymentMethod: "UPI",
    date: new Date().toISOString().split("T")[0],
  });

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
    },
  });

  // FETCH EXISTING CATEGORIES
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await API.get("/transactions", getConfig());

        const transactions = Array.isArray(response.data)
          ? response.data
          : response.data.transactions || [];

        const categories = transactions
          .map((transaction) => transaction.category)
          .filter(Boolean)
          .map((category) => category.trim());

        setExistingCategories([...new Set(categories)].sort());
      } catch (err) {
        console.error("Could not load category suggestions:", err);
      }
    };

    fetchCategories();
  }, []);

  // CATEGORY OPTIONS BASED ON TRANSACTION TYPE
  const predefinedCategories =
    formData.type === "income"
      ? incomeCategories
      : expenseCategories;

  const categoryOptions = [
    ...new Set([
      ...predefinedCategories,
      ...existingCategories,
    ]),
  ];

  // HANDLE INPUT CHANGES
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "type" ? { category: "" } : {}),
    }));

    setError("");
    setMessage("");
  };

  // SUBMIT TRANSACTION
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!formData.category.trim()) {
      setError("Please enter or select a category.");
      return;
    }

    if (!formData.amount || Number(formData.amount) <= 0) {
      setError("Please enter an amount greater than zero.");
      return;
    }

    try {
      setLoading(true);

      await API.post(
        "/transactions",
        {
          type: formData.type,
          amount: Number(formData.amount),
          category: formData.category.trim(),
          paymentMethod: formData.paymentMethod,
          date: formData.date,
        },
        getConfig()
      );

      setMessage("Transaction added successfully!");

      setTimeout(() => {
        navigate("/transactions");
      }, 1000);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add transaction. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-transaction-page">
      <div className="add-transaction-container">

        <div className="add-transaction-header">
          <h2>Add New Transaction</h2>
          <p>Record your income and expenses.</p>
        </div>

        {error && <div className="form-error">{error}</div>}
        {message && <div className="form-success">{message}</div>}

        <form onSubmit={handleSubmit}>

          {/* TRANSACTION TYPE */}

          <div className="add-form-group">
            <label>Transaction Type</label>
            <select
              name="type"
              value={formData.type}
              onChange={handleChange}
              required
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </div>

          {/* AMOUNT */}

          <div className="add-form-group">
            <label>Amount (₹)</label>
            <input
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="Enter amount"
              min="0.01"
              step="0.01"
              required
            />
          </div>

          {/* CATEGORY */}

          <div className="add-form-group">
            <label>Category</label>

            <input
              type="text"
              name="category"
              list="category-suggestions"
              value={formData.category}
              onChange={handleChange}
              placeholder="Select or enter a category"
              autoComplete="off"
              required
            />

            <datalist id="category-suggestions">
              {categoryOptions.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>

            <small>
              Choose a suggested category or enter your own.
            </small>
          </div>

          {/* PAYMENT METHOD */}

          <div className="add-form-group">
            <label>Payment Method</label>
            <select
              name="paymentMethod"
              value={formData.paymentMethod}
              onChange={handleChange}
              required
            >
              <option value="UPI">UPI</option>
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
            </select>
          </div>

          {/* DATE */}

          <div className="add-form-group">
            <label>Date</label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              required
            />
          </div>

          {/* ACTION BUTTONS */}

          <div className="add-transaction-actions">

            <button
              type="submit"
              className="save-transaction-btn"
              disabled={loading}
            >
              <PlusCircle size={18} />
              {loading ? "Saving..." : "Add Transaction"}
            </button>

            <button
              type="button"
              className="cancel-transaction-btn"
              onClick={() => navigate("/transactions")}
              disabled={loading}
            >
              <X size={18} />
              Cancel
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}

export default AddTransaction;
