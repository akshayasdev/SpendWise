
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PlusCircle, X } from "lucide-react";
import API from "../../services/api";
import "./AddTransaction.css";

function AddTransaction() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    type: "expense",
    amount: "",
    category: "",
    description: "",
    paymentMethod: "UPI",
    date: new Date().toISOString().split("T")[0],
  });

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem("spendwiseToken")}`,
    },
  });

  // Fetch existing categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await API.get("/transactions", getConfig());

        const transactions = Array.isArray(response.data)
          ? response.data
          : response.data.transactions || [];

        const existingCategories = transactions
          .map((transaction) => transaction.category)
          .filter(Boolean);

        setCategories([
          ...new Set(
            existingCategories.map((category) => category.trim())
          ),
        ].sort());
      } catch (err) {
        console.error("Could not load category suggestions:", err);
      }
    };

    fetchCategories();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Submit transaction
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!formData.category.trim()) {
      setError("Please enter a category.");
      return;
    }

    if (Number(formData.amount) <= 0) {
      setError("Please enter an amount greater than zero.");
      return;
    }

    try {
      setLoading(true);

      await API.post(
        "/transactions",
        {
          ...formData,
          amount: Number(formData.amount),
          category: formData.category.trim(),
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

          <div className="add-form-group">
            <label>Category</label>
            <input
              type="text"
              name="category"
              list="category-suggestions"
              value={formData.category}
              onChange={handleChange}
              placeholder="Enter any category"
              required
            />

            <datalist id="category-suggestions">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>

            <small>
              Enter any category you want, or select an existing suggestion.
            </small>
          </div>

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

          <div className="add-form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Add a description (optional)"
              rows="3"
            />
          </div>

          {/* Form Action Buttons */}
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
