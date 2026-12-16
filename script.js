
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");

function addMessage(message, sender) {
    const paragraph = document.createElement("p");

    paragraph.textContent =
        (sender === "user" ? "You: " : "AI Teacher: ") + message;

    chatBox.appendChild(paragraph);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function sendMessage() {
    const message = userInput.value.trim();

    if (message === "") {
        return;
    }

    addMessage(message, "user");
    userInput.value = "";

    addMessage(
        "Great! Your message was received. AI connection is coming soon!",
        "ai"
    );
}

sendButton.addEventListener("click", sendMessage);

userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
});
