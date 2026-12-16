const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");

const API_URL = "https://speakup-ai-jzr7.onrender.com/chat";

let history = [];
const MAX_HISTORY_MESSAGES = 20;

// Format AI replies:
// Maximum 4 words per line.
function formatAIReply(text) {
    const cleanText = text
        .replace(/\*\*/g, "")
        .replace(/\*/g, "")
        .replace(/__/g, "")
        .replace(/`/g, "")
        .trim();

    return cleanText
        .split("\n")
        .map(originalLine => {
            const words = originalLine.trim().split(/\s+/);

            if (!originalLine.trim()) {
                return "";
            }

            const lines = [];

            for (let i = 0; i < words.length; i += 4) {
                lines.push(words.slice(i, i + 4).join(" "));
            }

            return lines.join("\n");
        })
        .join("\n");
}

// Display messages
function addMessage(message, sender) {
    const paragraph = document.createElement("p");

    const formattedMessage =
        sender === "ai"
            ? formatAIReply(message)
            : message;

    paragraph.textContent =
        (sender === "user" ? "You: " : "AI Teacher: ") +
        formattedMessage;

    paragraph.style.whiteSpace = "pre-wrap";
    paragraph.style.lineHeight = "1.7";

    chatBox.appendChild(paragraph);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Send message to AI
async function sendMessage() {
    const message = userInput.value.trim();

    if (!message || sendButton.disabled) {
        return;
    }

    addMessage(message, "user");

    userInput.value = "";
    sendButton.disabled = true;

    const loadingMessage = document.createElement("p");

    loadingMessage.textContent = "AI Teacher: Thinking...";
    chatBox.appendChild(loadingMessage);

    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const response = await fetch(API_URL, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                message: message,
                history: history
            })
        });

        const data = await response.json();

        loadingMessage.remove();

        if (!response.ok) {
            throw new Error(
                data.error || "Something went wrong."
            );
        }

        if (!data.reply) {
            throw new Error("The AI returned an empty reply.");
        }

        // Display organized AI response
        addMessage(data.reply, "ai");

        // Save conversation history
        history.push(
            {
                role: "user",
                parts: [{ text: message }]
            },
            {
                role: "model",
                parts: [{ text: data.reply }]
            }
        );

        // Keep only the latest 20 messages
        if (history.length > MAX_HISTORY_MESSAGES) {
            history = history.slice(-MAX_HISTORY_MESSAGES);
        }

    } catch (error) {
        loadingMessage.remove();

        addMessage(
            "Sorry, I couldn't connect. Please try again.",
            "ai"
        );

        console.error("Chat Error:", error);

    } finally {
        sendButton.disabled = false;
        userInput.focus();
    }
}

// Send button
sendButton.addEventListener("click", sendMessage);

// Enter key
userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});