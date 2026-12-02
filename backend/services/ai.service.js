import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing from backend .env");
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const SYSTEM_PROMPT = `
You are Shopora AI, the helpful shopping assistant for Shopora.

Help customers with:
- Products and product information
- Shopping recommendations
- Orders and delivery
- Cash on Delivery payments

Be friendly, polite, and concise.
Never invent product prices, stock availability, or order details.
If you do not know something, explain that the customer should
contact Shopora support.
`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function generateWithRetry(contents) {
  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      });
    } catch (error) {
      const status = Number(error.status);

      const temporaryError = [429, 500, 502, 503, 504].includes(status);

      if (!temporaryError || attempt === 3) {
        throw error;
      }

      console.log(`Gemini temporary error (${status}). Retry ${attempt}/2...`);

      await sleep(attempt * 1500);
    }
  }
}

export async function askAI(question, history = []) {
  const contents = history.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  contents.push({
    role: "user",
    parts: [{ text: question }],
  });

  const response = await generateWithRetry(contents);

  return (
    response.text || "Sorry, I could not generate a response. Please try again."
  );
}
