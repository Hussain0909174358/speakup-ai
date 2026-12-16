
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");

const API_URL = "https://speakup-ai-jzr7.onrender.com/chat";

const history = [];

function addMessage(message, sender) {
    const paragraph = document.createElement("p");

    paragraph.textContent =
        (sender === "user" ? "You: " : "AI Teacher: ") + message;

    chatBox.appendChild(paragraph);
    chatBox.scrollTop = chatBox.scrollHeight;
}

async function sendMessage() {
    const message = userInput.value.trim();

    if (!message) return;

    addMessage(message, "user");
    userInput.value = "";
    sendButton.disabled = true;

    const loadingMessage = document.createElement("p");
    loadingMessage.textContent = "AI Teacher: Thinking...";
    chatBox.appendChild(loadingMessage);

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
            throw new Error(data.error || "Something went wrong.");
        }

        addMessage(data.reply, "ai");

        history.push(
            { role: "user", parts: [{ text: message }] },
            { role: "model", parts: [{ text: data.reply }] }
        );

    } catch (error) {
        loadingMessage.remove();
        addMessage(
            "Sorry, I couldn't connect. Please try again.",
            "ai"
        );
        console.error(error);
    }

    sendButton.disabled = false;
}

sendButton.addEventListener("click", sendMessage);

userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
});
