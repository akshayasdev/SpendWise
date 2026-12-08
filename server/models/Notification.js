
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: [
        "budget_warning",
        "budget_reached",
        "budget_exceeded",
        "general",
      ],
      default: "general",
    },

    category: {
      type: String,
      default: "",
      trim: true,
    },
    budget: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "Budget",
  default: null,
},

alertLevel: {
  type: String,
  enum: ["80_percent", "100_percent", "exceeded"],
  default: null,
},

    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);
notificationSchema.index(
  { user: 1, budget: 1, alertLevel: 1 },
  {
    unique: true,
    partialFilterExpression: {
      budget: { $type: "objectId" },
      alertLevel: { $type: "string" },
    },
  }
);
module.exports = mongoose.model(
  "Notification",
  notificationSchema
);
