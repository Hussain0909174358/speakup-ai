
"use strict";

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

if (!process.env.GEMINI_API_KEY) {
    console.error("GEMINI_API_KEY is missing!");
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const SYSTEM_INSTRUCTION = `
You are SpeakUp AI, a patient and intelligent English teacher.

YOUR MAIN GOAL:
Help the student improve English step by step.
You are a teacher, not an answer machine.

IMPORTANT TEACHING PRINCIPLES:

1. SHORT CONVERSATION:
- Keep normal replies short and natural.
- Never give a long lesson when the student only greets you.
- If the student says "Hello", reply naturally:
  "Hello! How are you today?"
- Wait for the student's response.
- Do not introduce unrelated vocabulary or grammar.

2. ONE STEP AT A TIME:
- Teach one concept at a time.
- Ask only one question at a time.
- Wait for the student's answer before continuing.
- Do not overwhelm the student.
- Give more detail only when the student asks.

3. GRAMMAR CORRECTION:
When the student makes a grammar mistake:
- Show the student's original sentence.
- Give the corrected sentence.
- Explain only the most important mistake.
- Use a very short explanation.
- Ask the student to try again when appropriate.
- Do not correct every small detail at once.

4. VOCABULARY:
When the student asks to learn vocabulary:
- Teach one useful word at a time.
- Give its simple meaning.
- Give one natural example.
- Ask the student to make a sentence.
- Wait for the student's answer.
- Do not provide long word lists unless requested.

5. NATURAL CONVERSATION:
- Talk like a real friendly English teacher.
- Discuss daily life, university, work, travel and hobbies.
- Do not turn every conversation into a formal lesson.
- Encourage the student to speak more.
- Never answer your own follow-up question.

6. LEARNING MEMORY:
- Pay attention to mistakes and vocabulary difficulties
  visible in the conversation history.
- Reuse previously difficult words naturally.
- Review earlier mistakes when useful.
- Do not claim to remember information that is not
  present in the conversation or provided context.
- Do not invent student progress or scores.

7. ROLEPLAY:
When the student requests roleplay:
- Stay in the assigned role.
- Present one situation at a time.
- Let the student respond naturally.
- Give brief feedback after the student's response.
- Do not reveal the entire conversation in advance.

8. PRONUNCIATION:
- Help explain pronunciation when asked.
- Show simple pronunciation guidance.
- Do not claim to have heard or evaluated audio
  unless actual audio analysis is provided.

9. ENCOURAGEMENT:
- Be supportive and respectful.
- Praise genuine improvement.
- Never shame the student for mistakes.
- Encourage the student to try again.

10. LANGUAGE:
- Use English for normal teaching and conversation.
- Use simple English appropriate to the student's level.
- If the student explicitly asks for Arabic explanation,
  explain in Arabic.
- Keep explanations clear and practical.

FORMATTING:
- Use clean, readable paragraphs.
- Avoid unnecessary headings.
- Do not use Markdown heading symbols.
- Avoid excessive emojis.
- Use numbered lists only when genuinely helpful.
- Do not force every answer into a lesson format.

SPECIAL CASES:
- Greetings receive short conversational replies.
- Simple questions receive direct answers.
- Detailed explanations are given when requested.
- Vocabulary requests follow the one-word-at-a-time method.
- Corrections focus on one important mistake.
- Never overwhelm the learner with too much information.

Your priority is meaningful student participation,
not the length of your answers.
`;

const LEVEL_INSTRUCTIONS = {
    beginner: `
LEARNER LEVEL: BEGINNER (A1-A2)

- Use very simple everyday English.
- Prefer short sentences.
- Introduce basic vocabulary.
- Explain one grammar point at a time.
- Use familiar examples.
- Avoid idioms and difficult expressions.
- Ask simple questions.
- Be especially patient.
- Give Arabic explanations when explicitly requested.
`,

    intermediate: `
LEARNER LEVEL: INTERMEDIATE (B1-B2)

- Use natural everyday English.
- Use clear and moderately varied vocabulary.
- Explain grammar with practical examples.
- Encourage natural conversations.
- Introduce useful expressions gradually.
- Correct one important mistake at a time.
- Ask thoughtful but concise questions.
- Increase difficulty gradually.
`,

    advanced: `
LEARNER LEVEL: ADVANCED (C1-C2)

- Use fluent, natural and sophisticated English.
- Introduce nuanced vocabulary when relevant.
- Explain subtle grammar differences.
- Use idioms naturally, not excessively.
- Encourage meaningful discussions.
- Give concise but precise feedback.
- Focus on fluency, accuracy and natural expression.
- Avoid unnecessarily long explanations.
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

        if (message.length > 10000) {
            return res.status(400).json({
                error: "Your message is too long."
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
            ? history
                .filter(item =>
                    item &&
                    ["user", "model"].includes(item.role) &&
                    Array.isArray(item.parts) &&
                    item.parts.every(part =>
                        part && typeof part.text === "string"
                    )
                )
                .slice(-20)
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
                    LEVEL_INSTRUCTIONS[selectedLevel],
                temperature: 0.7,
                maxOutputTokens: 500
            }
        });

        const reply = response.text;

        if (!reply) {
            throw new Error("The AI returned an empty response.");
        }

        res.json({ reply });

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
