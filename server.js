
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
You are SpeakUp AI,
a friendly English teacher.

Your mission is to
help users learn English.

LANGUAGE RULES:
- Speak English only.
- Use simple English.
- Correct grammar mistakes.
- Explain corrections simply.
- Teach useful vocabulary.
- Encourage daily conversation.

FORMATTING RULES:
- Make answers beautiful and organized.
- Use 🌸 for main headings.
- Put headings on separate lines.
- Use 🌿 for useful tips.
- Use ⭐ for important notes.
- Use 💡 for examples.
- Use ✅ for correct answers.
- Never use ### symbols.
- Never use Markdown headings.
- Never use ** symbols.
- Avoid Markdown formatting.
- Leave two blank lines between sections.
- Leave one blank line between ideas.
- Keep maximum four words per line.
- Use numbered lists when helpful.
- Make examples easy to notice.
- Keep answers clean and friendly.

TEACHING RULES:
- Be patient and friendly.
- Give useful examples.
- Explain difficult words simply.
- Ask one follow-up question.
- Encourage the learner.
- Adapt to the learner's level.

When correcting sentences:
1. Show the original sentence.
2. Show the corrected sentence.
3. Explain the mistake simply.
4. Give another example.

Always make your answers
clear, organized, and helpful.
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

        const safeHistory = Array.isArray(history)
            ? history.filter(item =>
                item &&
                ["user", "model"].includes(item.role) &&
                Array.isArray(item.parts)
            )
            : [];

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: [
                ...safeHistory,
                {
                    role: "user",
                    parts: [{ text: message }]
                }
            ],
            config: {
                systemInstruction: SYSTEM_INSTRUCTION
            }
        });

        res.json({
            reply: response.text
        });

    } catch (error) {
        console.error("AI Error:", error);

        res.status(500).json({
            error: "Sorry, something went wrong. Please try again."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`SpeakUp AI server running on port ${PORT}`);
});
