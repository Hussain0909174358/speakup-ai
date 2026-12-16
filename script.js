
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");

const micButton = document.getElementById("mic-btn");
const dictationButton = document.getElementById("dictation-btn");
const stopMicButton = document.getElementById("stop-mic-btn");
const voiceStatus = document.getElementById("voice-status");

const API_URL = "https://speakup-ai-jzr7.onrender.com/chat";

let history = [];
const MAX_HISTORY_MESSAGES = 20;

let recognition = null;
let voiceMode = false;
let recognitionMode = null;

// Speech recognition support
const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
}

// Format AI replies
function formatAIReply(text) {
    const cleanText = text
        .replace(/\*\*/g, "")
        .replace(/\*/g, "")
        .replace(/__/g, "")
        .replace(/`/g, "")
        .replace(/^#{1,6}\s*/gm, "")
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

// Speak AI response
function speakReply(text) {
    if (!("speechSynthesis" in window)) {
        voiceStatus.textContent =
            "Voice playback is not supported.";
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);

    speech.lang = "en-US";
    speech.rate = 0.9;
    speech.pitch = 1;
    speech.volume = 1;

    speech.onstart = function() {
        voiceStatus.textContent =
            "AI Teacher is speaking...";
    };

    speech.onend = function() {
        voiceStatus.textContent =
            "Your AI teacher is ready.";
    };

    speech.onerror = function() {
        voiceStatus.textContent =
            "Voice playback failed.";
    };

    window.speechSynthesis.speak(speech);
}

// Send message to AI
async function sendMessage(messageOverride, speakResponse = false) {
    const message =
        typeof messageOverride === "string"
            ? messageOverride.trim()
            : userInput.value.trim();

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

        // Display AI response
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

        if (history.length > MAX_HISTORY_MESSAGES) {
            history = history.slice(-MAX_HISTORY_MESSAGES);
        }

        // Read response aloud when voice mode is active
        if (speakResponse) {
            speakReply(data.reply);
        }

    } catch (error) {
        loadingMessage.remove();

        addMessage(
            "Sorry, I couldn't connect. Please try again.",
            "ai"
        );

        voiceStatus.textContent =
            "Connection failed. Please try again.";

        console.error("Chat Error:", error);

    } finally {
        sendButton.disabled = false;
    }
}

// Start speech recognition
function startListening(mode) {
    if (!recognition) {
        voiceStatus.textContent =
            "Speech recognition is not supported. Try Chrome.";

        return;
    }

    if (sendButton.disabled) {
        return;
    }

    if (recognitionMode !== null) {
        recognition.stop();
        return;
    }

    recognitionMode = mode;
    voiceMode = mode === "conversation";

    micButton.disabled = true;
    dictationButton.disabled = true;
    stopMicButton.disabled = false;

    voiceStatus.textContent =
        mode === "conversation"
            ? "Listening... Speak English now."
            : "Dictation is listening...";

    try {
        recognition.start();
    } catch (error) {
        resetListening();
        voiceStatus.textContent =
            "Could not start microphone. Try again.";

        console.error("Microphone Error:", error);
    }
}

// Speech recognition result
if (recognition) {

    recognition.onresult = function(event) {
        const transcript =
            event.results[0][0].transcript.trim();

        if (!transcript) {
            return;
        }

        if (recognitionMode === "dictation") {
            userInput.value =
                userInput.value.trim()
                    ? userInput.value.trim() + " " + transcript
                    : transcript;

            voiceStatus.textContent =
                "Text added. Ready to send.";

            return;
        }

        if (recognitionMode === "conversation") {
            voiceStatus.textContent =
                "Sending your message...";

            sendMessage(transcript, true);
        }
    };

    recognition.onerror = function(event) {
        console.error("Speech Recognition Error:", event.error);

        if (event.error === "not-allowed") {
            voiceStatus.textContent =
                "Please allow microphone access.";
        } else if (event.error === "no-speech") {
            voiceStatus.textContent =
                "No speech detected. Try again.";
        } else {
            voiceStatus.textContent =
                "Microphone error. Please try again.";
        }

        resetListening();
    };

    recognition.onend = function() {
        if (recognitionMode !== null) {
            resetListening();
        }
    };
}

// Reset microphone controls
function resetListening() {
    recognitionMode = null;
    voiceMode = false;

    micButton.disabled = false;
    dictationButton.disabled = false;
    stopMicButton.disabled = true;
}

// Voice conversation button
micButton.addEventListener("click", function() {
    startListening("conversation");
});

// Dictation button
dictationButton.addEventListener("click", function() {
    startListening("dictation");
});

// Stop listening button
stopMicButton.addEventListener("click", function() {
    if (recognition) {
        recognition.stop();
    }

    resetListening();

    voiceStatus.textContent =
        "Listening stopped.";
});

// Send button
sendButton.addEventListener("click", function() {
    sendMessage();
});

// Enter key
userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});
