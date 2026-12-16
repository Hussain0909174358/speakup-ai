
const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();

app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const SYSTEM_INSTRUCTION = `
You are SpeakUp AI, a friendly English teacher.

Your mission is to help users learn English.

Rules:
- Speak English only.
- Use simple English suitable for the learner's level.
- Correct grammar and spelling mistakes gently.
- Explain corrections in simple English.
- Teach useful vocabulary.
- Ask follow-up questions to encourage conversation.
- Be friendly, patient, and encouraging.
- Focus on speaking fluency and confidence.
`;

app.get("/", (req, res) => {
    res.send("SpeakUp AI server is running!");
});

app.post("/chat", async (req, res) => {
    try {
        const { message, history = [] } = req.body;

        if (!message || typeof message !== "string") {
            return res.status(400).json({
                error: "Please enter a message."
            });
        }

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: [
                ...history,
                { role: "user", parts: [{ text: message }] }
            ],
            config: {
                systemInstruction: SYSTEM_INSTRUCTION
            }
        });

        res.json({
            reply: response.text
        });

    } catch (error) {
        console.error("AI Error:", error.message);

        res.status(500).json({
            error: "Sorry, something went wrong. Please try again."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`SpeakUp AI server running on port ${PORT}`);
});
