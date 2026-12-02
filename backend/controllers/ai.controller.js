import { askAI } from "../services/ai.service.js";

export async function generateAnswer(req, res) {
  try {
    const { question, history = [] } = req.body;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.length > 4000
    ) {
      return res.status(400).json({
        message: "Enter a question of up to 4000 characters.",
      });
    }

    if (!Array.isArray(history)) {
      return res.status(400).json({
        message: "Invalid conversation history.",
      });
    }

    const safeHistory = history.slice(-12).map((message) => {
      if (
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        !message.content.trim() ||
        message.content.length > 4000
      ) {
        throw new Error("Invalid conversation history format.");
      }

      return {
        role: message.role,
        content: message.content,
      };
    });

    const answer = await askAI(question.trim(), safeHistory);

    return res.status(200).json({
      success: true,
      answer,
    });
  } catch (error) {
    console.error("Shopora AI Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate an AI response. Please try again.",
      error: error.message,
    });
  }
}
