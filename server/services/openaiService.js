
const OpenAI = require("openai");

let openaiClient;

const getOpenAIClient = () => {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error(
      "OPENAI_API_KEY is missing from the backend environment."
    );
  }

  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  return openaiClient;
};

const generateAIResponse = async ({
  message,
  history = [],
  financialContext = "",
}) => {
  if (!message || typeof message !== "string" || !message.trim()) {
    throw new Error("Please enter a message.");
  }

  const client = getOpenAIClient();

  // Keep only recent, valid conversation messages.
  const safeHistory = Array.isArray(history)
    ? history
        .filter(
          (item) =>
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string" &&
            item.content.trim()
        )
        .slice(-8)
        .map((item) => ({
          role: item.role,
          content: item.content.slice(0, 2000),
        }))
    : [];

  const input = [
    ...safeHistory,
    {
      role: "user",
      content: message.trim().slice(0, 2000),
    },
  ];

  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL || "gpt-5.4-mini",

    instructions: `
You are TallyTeal AI, a friendly personal finance assistant.

Your responsibilities:
- Explain income and expenses clearly.
- Help users understand their budgets.
- Suggest practical saving habits.
- Explain savings goals and spending patterns.
- Give simple, actionable financial education.

Rules:
- Be friendly, clear and beginner-friendly.
- Use Indian Rupees (₹) when discussing Indian currency.
- Use only the financial information supplied in the context.
- Never invent transactions, balances or financial figures.
- If information is missing, clearly say so.
- Do not request passwords, OTPs, API keys or bank credentials.
- Do not claim to execute payments or modify financial records.
- Do not guarantee investment returns or provide personalized investment instructions.
- Protect the user's financial privacy.

Financial context:
${String(financialContext).slice(0, 8000)}
`,

    input,

    max_output_tokens: 500,

    store: false,
  });

  const answer = response.output_text?.trim();

  if (!answer) {
    throw new Error("The AI did not return a response.");
  }

  return answer;
};

module.exports = {
  generateAIResponse,
};
