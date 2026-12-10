
import React, { useEffect, useState } from "react";
import {
  PiggyBank,
  Plus,
  Target,
  TrendingUp,
  CheckCircle2,
  CalendarDays,
  Wallet,
  Pencil,
  Trash2,
  X,
  ArrowDownCircle,
  History,
} from "lucide-react";

import API from "../../services/api";
import "./SavingsGoals.css";

function SavingsGoals() {
  const [goals, setGoals] = useState([]);

  const [summary, setSummary] = useState({
    totalGoals: 0,
    activeGoals: 0,
    completedGoals: 0,
    totalTarget: 0,
    totalSaved: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showGoalModal, setShowGoalModal] = useState(false);
  const [showContributionModal, setShowContributionModal] =
    useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const [editingGoal, setEditingGoal] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);

  const [goalForm, setGoalForm] = useState({
    name: "",
    targetAmount: "",
    deadline: "",
    category: "General",
  });

  const [contributionForm, setContributionForm] = useState({
    amount: "",
    note: "",
  });

  const token = localStorage.getItem("spendwiseToken");

  const getConfig = () => ({
    headers: {
      Authorization: `Bearer ${localStorage.getItem(
        "spendwiseToken"
      )}`,
    },
  });

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount || 0);

  const formatDate = (date) => {
    if (!date) return "No deadline";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // FETCH SAVINGS GOALS
  const fetchGoals = async () => {
    try {
      setError("");

      const response = await API.get(
        "/savings-goals",
        getConfig()
      );

      setGoals(response.data.goals || []);

      setSummary(
        response.data.summary || {
          totalGoals: 0,
          activeGoals: 0,
          completedGoals: 0,
          totalTarget: 0,
          totalSaved: 0,
        }
      );
    } catch (err) {
      console.error("Fetch savings goals error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load savings goals."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchGoals();
    } else {
      setLoading(false);
      setError("Please log in to view your savings goals.");
    }
  }, []);

  // RESET GOAL FORM
  const resetGoalForm = () => {
    setGoalForm({
      name: "",
      targetAmount: "",
      deadline: "",
      category: "General",
    });

    setEditingGoal(null);
  };

  // OPEN CREATE MODAL
  const openCreateModal = () => {
    resetGoalForm();
    setError("");
    setShowGoalModal(true);
  };

  // OPEN EDIT MODAL
  const openEditModal = (goal) => {
    setEditingGoal(goal);

    setGoalForm({
      name: goal.name,
      targetAmount: goal.targetAmount,
      deadline: goal.deadline
        ? goal.deadline.slice(0, 10)
        : "",
      category: goal.category || "General",
    });

    setError("");
    setShowGoalModal(true);
  };

  // HANDLE GOAL FORM
  const handleGoalChange = (e) => {
    setGoalForm({
      ...goalForm,
      [e.target.name]: e.target.value,
    });
  };

  // CREATE OR UPDATE GOAL
  const handleGoalSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      const payload = {
        name: goalForm.name.trim(),
        targetAmount: Number(goalForm.targetAmount),
        deadline: goalForm.deadline || null,
        category: goalForm.category,
      };

      if (editingGoal) {
        await API.put(
          `/savings-goals/${editingGoal._id}`,
          payload,
          getConfig()
        );

        setSuccess("Savings goal updated successfully.");
      } else {
        await API.post(
          "/savings-goals",
          payload,
          getConfig()
        );

        setSuccess("Savings goal created successfully.");
      }

      setShowGoalModal(false);
      resetGoalForm();

      await fetchGoals();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save savings goal."
      );
    }
  };

  // DELETE GOAL
  const handleDeleteGoal = async (goal) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${goal.name}" and its contribution history?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await API.delete(
        `/savings-goals/${goal._id}`,
        getConfig()
      );

      setSuccess("Savings goal deleted successfully.");

      await fetchGoals();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete savings goal."
      );
    }
  };

  // OPEN CONTRIBUTION MODAL
  const openContributionModal = (goal) => {
    setSelectedGoal(goal);

    setContributionForm({
      amount: "",
      note: "",
    });

    setError("");
    setShowContributionModal(true);
  };

  // HANDLE CONTRIBUTION FORM
  const handleContributionChange = (e) => {
    setContributionForm({
      ...contributionForm,
      [e.target.name]: e.target.value,
    });
  };

  // ADD CONTRIBUTION
  const handleContributionSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");
      setSuccess("");

      await API.post(
        `/savings-goals/${selectedGoal._id}/contributions`,
        {
          amount: Number(contributionForm.amount),
          note: contributionForm.note,
        },
        getConfig()
      );

      setShowContributionModal(false);

      setSuccess("Savings contribution added successfully.");

      await fetchGoals();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to add contribution."
      );
    }
  };

  // DELETE CONTRIBUTION
  const handleDeleteContribution = async (
    goal,
    contribution
  ) => {
    const confirmed = window.confirm(
      `Remove this ${formatCurrency(
        contribution.amount
      )} contribution?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await API.delete(
        `/savings-goals/${goal._id}/contributions/${contribution._id}`,
        getConfig()
      );

      setSuccess("Contribution removed successfully.");

      await fetchGoals();

      const updatedGoal = await API.get(
        `/savings-goals/${goal._id}`,
        getConfig()
      );

      setSelectedGoal(updatedGoal.data.goal);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to remove contribution."
      );
    }
  };

  // OPEN CONTRIBUTION HISTORY
  const openHistoryModal = (goal) => {
    setSelectedGoal(goal);
    setShowHistoryModal(true);
    setError("");
  };

  // CLOSE MODALS
  const closeAllModals = () => {
    setShowGoalModal(false);
    setShowContributionModal(false);
    setShowHistoryModal(false);
    resetGoalForm();
  };

  if (loading) {
    return (
      <div className="savings-loading">
        <div className="savings-spinner"></div>
        <p>Loading your savings goals...</p>
      </div>
    );
  }

  return (
    <div className="savings-page">
      {/* PAGE HEADER */}
      <div className="savings-page-header">
        <div>
          <div className="savings-heading-icon">
            <PiggyBank size={25} />
          </div>

          <h1>Savings Goals</h1>

          <p>
            Turn your dreams into savings, one step at a time.
          </p>
        </div>

        <button
          className="savings-primary-btn"
          onClick={openCreateModal}
        >
          <Plus size={19} />
          Create Goal
        </button>
      </div>

      {/* MESSAGES */}
      {error && (
        <div className="savings-message savings-error">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="savings-message savings-success">
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="savings-summary-grid">
        <div className="savings-summary-card">
          <div className="savings-summary-icon teal">
            <Target size={22} />
          </div>

          <div>
            <p>Total Goals</p>
            <h2>{summary.totalGoals}</h2>
          </div>
        </div>

        <div className="savings-summary-card">
          <div className="savings-summary-icon green">
            <Wallet size={22} />
          </div>

          <div>
            <p>Total Saved</p>
            <h2>{formatCurrency(summary.totalSaved)}</h2>
          </div>
        </div>

        <div className="savings-summary-card">
          <div className="savings-summary-icon orange">
            <TrendingUp size={22} />
          </div>

          <div>
            <p>Active Goals</p>
            <h2>{summary.activeGoals}</h2>
          </div>
        </div>

        <div className="savings-summary-card">
          <div className="savings-summary-icon purple">
            <CheckCircle2 size={22} />
          </div>

          <div>
            <p>Completed Goals</p>
            <h2>{summary.completedGoals}</h2>
          </div>
        </div>
      </div>

      {/* TOTAL SAVINGS OVERVIEW */}
      <div className="savings-overview">
        <div>
          <span>Total Savings Progress</span>
          <h2>{formatCurrency(summary.totalSaved)}</h2>
          <p>
            Across {summary.totalGoals} savings goal
            {summary.totalGoals === 1 ? "" : "s"}
          </p>
        </div>

        <div className="savings-overview-right">
          <span>Total Target</span>
          <h3>{formatCurrency(summary.totalTarget)}</h3>
        </div>
      </div>

      {/* GOALS SECTION */}
      <div className="savings-section-header">
        <div>
          <h2>Your Goals</h2>
          <p>Track your progress and keep saving.</p>
        </div>
      </div>

      {goals.length === 0 ? (
        <div className="savings-empty-state">
          <div className="savings-empty-icon">
            <PiggyBank size={42} />
          </div>

          <h3>Start your savings journey!</h3>

          <p>
            Create your first savings goal and work towards
            something you love.
          </p>

          <button
            className="savings-primary-btn"
            onClick={openCreateModal}
          >
            <Plus size={18} />
            Create Your First Goal
          </button>
        </div>
      ) : (
        <div className="savings-goals-grid">
          {goals.map((goal) => {
            const percentage = Math.min(
              100,
              Math.round(
                (goal.savedAmount / goal.targetAmount) * 100
              )
            );

            const remaining = Math.max(
              0,
              goal.targetAmount - goal.savedAmount
            );

            return (
              <div
                className="savings-goal-card"
                key={goal._id}
              >
                <div className="savings-goal-card-top">
                  <div className="savings-goal-icon">
                    <PiggyBank size={23} />
                  </div>

                  <span
                    className={`savings-status ${
                      goal.status === "completed"
                        ? "completed"
                        : "active"
                    }`}
                  >
                    {goal.status === "completed"
                      ? "Completed"
                      : "Active"}
                  </span>
                </div>

                <h3>{goal.name}</h3>

                <div className="savings-goal-amounts">
                  <div>
                    <span>Saved</span>
                    <strong>
                      {formatCurrency(goal.savedAmount)}
                    </strong>
                  </div>

                  <div className="target-amount">
                    <span>Target</span>
                    <strong>
                      {formatCurrency(goal.targetAmount)}
                    </strong>
                  </div>
                </div>

                <div className="savings-progress-track">
                  <div
                    className="savings-progress-fill"
                    style={{ width: `${percentage}%` }}
                  ></div>
                </div>

                <div className="savings-progress-labels">
                  <span>{percentage}% completed</span>

                  <span>
                    {formatCurrency(remaining)} left
                  </span>
                </div>

                <div className="savings-goal-details">
                  <span>
                    <Target size={15} />
                    {goal.category || "General"}
                  </span>

                  <span>
                    <CalendarDays size={15} />
                    {formatDate(goal.deadline)}
                  </span>
                </div>

                <div className="savings-goal-actions">
                  {goal.status !== "completed" && (
                    <button
                      className="savings-add-btn"
                      onClick={() =>
                        openContributionModal(goal)
                      }
                    >
                      <Plus size={16} />
                      Add Savings
                    </button>
                  )}

                  <button
                    className="savings-icon-btn"
                    title="Contribution history"
                    onClick={() => openHistoryModal(goal)}
                  >
                    <History size={17} />
                  </button>

                  <button
                    className="savings-icon-btn"
                    title="Edit goal"
                    onClick={() => openEditModal(goal)}
                  >
                    <Pencil size={17} />
                  </button>

                  <button
                    className="savings-icon-btn delete"
                    title="Delete goal"
                    onClick={() => handleDeleteGoal(goal)}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT GOAL MODAL */}
      {showGoalModal && (
        <div
          className="savings-modal-overlay"
          onClick={closeAllModals}
        >
          <div
            className="savings-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="savings-modal-header">
              <div>
                <h2>
                  {editingGoal
                    ? "Edit Savings Goal"
                    : "Create Savings Goal"}
                </h2>

                <p>Plan your next financial milestone.</p>
              </div>

              <button onClick={closeAllModals}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleGoalSubmit}>
              <label>Goal Name *</label>

              <input
                type="text"
                name="name"
                placeholder="e.g. New Laptop"
                value={goalForm.name}
                onChange={handleGoalChange}
                maxLength={80}
                required
              />

              <label>Target Amount (₹) *</label>

              <input
                type="number"
                name="targetAmount"
                placeholder="Enter target amount"
                value={goalForm.targetAmount}
                onChange={handleGoalChange}
                min={
                  editingGoal
                    ? editingGoal.savedAmount
                    : 0.01
                }
                step="0.01"
                required
              />

              <label>Category</label>

              <select
                name="category"
                value={goalForm.category}
                onChange={handleGoalChange}
              >
                <option value="General">General</option>
                <option value="Technology">Technology</option>
                <option value="Travel">Travel</option>
                <option value="Education">Education</option>
                <option value="Emergency">Emergency Fund</option>
                <option value="Vehicle">Vehicle</option>
                <option value="Home">Home</option>
                <option value="Other">Other</option>
              </select>

              <label>Target Deadline</label>

              <input
                type="date"
                name="deadline"
                value={goalForm.deadline}
                onChange={handleGoalChange}
              />

              <div className="savings-modal-actions">
                <button
                  type="button"
                  className="savings-cancel-btn"
                  onClick={closeAllModals}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="savings-primary-btn"
                >
                  {editingGoal ? "Save Changes" : "Create Goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD CONTRIBUTION MODAL */}
      {showContributionModal && selectedGoal && (
        <div
          className="savings-modal-overlay"
          onClick={closeAllModals}
        >
          <div
            className="savings-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="savings-modal-header">
              <div>
                <h2>Add Savings</h2>
                <p>{selectedGoal.name}</p>
              </div>

              <button onClick={closeAllModals}>
                <X size={21} />
              </button>
            </div>

            <div className="savings-remaining-box">
              <span>Remaining Amount</span>

              <strong>
                {formatCurrency(
                  selectedGoal.targetAmount -
                    selectedGoal.savedAmount
                )}
              </strong>
            </div>

            <form onSubmit={handleContributionSubmit}>
              <label>Contribution Amount (₹) *</label>

              <input
                type="number"
                name="amount"
                placeholder="Enter amount"
                value={contributionForm.amount}
                onChange={handleContributionChange}
                min="0.01"
                max={
                  selectedGoal.targetAmount -
                  selectedGoal.savedAmount
                }
                step="0.01"
                required
              />

              <label>Note</label>

              <textarea
                name="note"
                placeholder="e.g. Monthly savings"
                value={contributionForm.note}
                onChange={handleContributionChange}
                maxLength={200}
                rows={3}
              />

              <div className="savings-modal-actions">
                <button
                  type="button"
                  className="savings-cancel-btn"
                  onClick={closeAllModals}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="savings-primary-btn"
                >
                  <Plus size={17} />
                  Add Contribution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONTRIBUTION HISTORY MODAL */}
      {showHistoryModal && selectedGoal && (
        <div
          className="savings-modal-overlay"
          onClick={closeAllModals}
        >
          <div
            className="savings-modal savings-history-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="savings-modal-header">
              <div>
                <h2>Contribution History</h2>
                <p>{selectedGoal.name}</p>
              </div>

              <button onClick={closeAllModals}>
                <X size={21} />
              </button>
            </div>

            <div className="savings-history-total">
              <span>Total Saved</span>

              <strong>
                {formatCurrency(selectedGoal.savedAmount)}
              </strong>
            </div>

            {selectedGoal.contributions?.length > 0 ? (
              <div className="savings-history-list">
                {[...selectedGoal.contributions]
                  .reverse()
                  .map((contribution) => (
                    <div
                      className="savings-history-item"
                      key={contribution._id}
                    >
                      <div className="savings-history-icon">
                        <ArrowDownCircle size={21} />
                      </div>

                      <div className="savings-history-info">
                        <strong>
                          {contribution.note ||
                            "Savings contribution"}
                        </strong>

                        <span>
                          {formatDate(contribution.date)}
                        </span>
                      </div>

                      <div className="savings-history-right">
                        <strong>
                          +{formatCurrency(contribution.amount)}
                        </strong>

                        <button
                          onClick={() =>
                            handleDeleteContribution(
                              selectedGoal,
                              contribution
                            )
                          }
                          title="Remove contribution"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <div className="savings-history-empty">
                <History size={35} />
                <p>No contributions yet.</p>
              </div>
            )}

            <div className="savings-modal-actions">
              <button
                className="savings-cancel-btn"
                onClick={closeAllModals}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SavingsGoals;
