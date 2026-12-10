
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  chatWithAI,
} = require("../controllers/aiController");

// All AI routes require authentication.
router.use(protect);

// AI chatbot endpoint
router.post("/chat", chatWithAI);

module.exports = router;
