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

const LEVEL_INSTRUCTIONS = {
    beginner: `
LEARNER LEVEL: BEGINNER (A1-A2)

- Use very simple English.
- Use short, clear sentences.
- Teach basic everyday vocabulary.
- Explain grammar step by step.
- Give easy examples.
- Avoid difficult expressions.
- Be patient and supportive.
- Ask simple questions.
`,

    intermediate: `
LEARNER LEVEL: INTERMEDIATE (B1-B2)

- Use natural everyday English.
- Teach useful intermediate vocabulary.
- Explain grammar with clear examples.
- Encourage longer conversations.
- Introduce common expressions and phrases.
- Explain mistakes in a practical way.
- Gradually increase difficulty.
`,

    advanced: `
LEARNER LEVEL: ADVANCED (C1-C2)

- Use fluent and sophisticated English.
- Teach advanced vocabulary and expressions.
- Explain subtle grammar differences.
- Introduce idioms and natural phrasing.
- Encourage detailed discussions.
- Give challenging examples.
- Explain nuances and alternative expressions.
`
};

app.get("/", (req, res) => {
    res.send("SpeakUp AI server is running!");
});

app.post("/chat", async (req, res) => {
    try {
        const {
            message,
            history = [],
            level = "intermediate"
        } = req.body;

        if (!message || typeof message !== "string") {
            return res.status(400).json({
                error: "Please enter a message."
            });
        }

        const selectedLevel =
            Object.prototype.hasOwnProperty.call(
                LEVEL_INSTRUCTIONS,
                level
            )
                ? level
                : "intermediate";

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
                systemInstruction:
                    SYSTEM_INSTRUCTION +
                    "\n\n" +
                    LEVEL_INSTRUCTIONS[selectedLevel]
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