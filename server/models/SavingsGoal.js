
const mongoose = require("mongoose");

// Individual savings contribution
const contributionSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    date: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

// Savings Goal Schema
const savingsGoalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    targetAmount: {
      type: Number,
      required: true,
      min: 0.01,
    },

    savedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    deadline: {
      type: Date,
      default: null,
    },

    category: {
      type: String,
      trim: true,
      default: "General",
    },

    contributions: {
      type: [contributionSchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["active", "completed"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

// Automatically update goal status before saving
savingsGoalSchema.pre("save", function () {
  this.status =
    this.savedAmount >= this.targetAmount
      ? "completed"
      : "active";
});

// Index for retrieving a user's goals
savingsGoalSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("SavingsGoal", savingsGoalSchema);
