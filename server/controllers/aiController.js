
const chatWithAI = async (req, res) => {
  return res.status(503).json({
    success: false,
    mode: "demo",
    message:
      "The AI service is temporarily unavailable. Please use the TallyTeal demo assistant.",
  });
};

module.exports = {
  chatWithAI,
};
