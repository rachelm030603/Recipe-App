import express from "express";
import cors from "cors";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173" }));
app.use(express.json());

// Store image in memory (no disk writes needed)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  fileFilter: (_, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Only image files are allowed"));
  },
});

// ─── Gemini client ────────────────────────────────────────────────────────────
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

// ─── Prompt ───────────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are a professional chef and nutritionist.
Analyze the image of food ingredients and respond with ONLY a valid JSON object — no markdown, no backticks, no explanation.

The JSON must follow this exact schema:
{
  "ingredients": [
    { "name": "string", "quantity": "estimated amount or null", "notes": "optional tip or null" }
  ],
  "recipe": {
    "name": "string",
    "description": "1-2 sentence description of the dish",
    "prepTime": "X mins",
    "cookTime": "X mins",
    "totalTime": "X mins",
    "servings": number,
    "difficulty": "Easy" | "Medium" | "Hard",
    "cuisine": "string",
    "steps": [
      { "step": number, "title": "string", "instruction": "string" }
    ],
    "tips": ["optional pro tip 1", "optional pro tip 2"]
  }
}`;

// ─── Route: POST /analyze ─────────────────────────────────────────────────────
app.post("/analyze", upload.single("image"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No image file provided" });
  }

  try {
    // Convert buffer to Gemini-compatible inline data
    const imageData = {
      inlineData: {
        data: req.file.buffer.toString("base64"),
        mimeType: req.file.mimetype,
      },
    };

    const result = await model.generateContent([SYSTEM_PROMPT, imageData]);
    const text = result.response.text().trim();

    // Strip any accidental markdown fences
    const cleaned = text.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error("Gemini returned non-JSON:\n", text);
      return res.status(502).json({ error: "AI returned an unexpected response format. Try again." });
    }

    return res.json({ success: true, data: parsed });
  } catch (err) {
    console.error("Gemini API error:", err);

    if (err.message?.includes("API_KEY")) {
      return res.status(401).json({ error: "Invalid Gemini API key. Check your .env file." });
    }
    if (err.message?.includes("SAFETY")) {
      return res.status(422).json({ error: "Image was blocked by safety filters. Try a different photo." });
    }

    return res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get("/health", (_, res) => res.json({ status: "ok", model: "gemini-1.5-flash" }));

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🍳  Recipe API running at http://localhost:${PORT}`);
  console.log(`   POST /analyze  — send a multipart image to get ingredients + recipe`);
  console.log(`   GET  /health   — check server status\n`);
});
