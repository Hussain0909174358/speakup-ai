
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");

const micButton = document.getElementById("mic-btn");
const dictationButton = document.getElementById("dictation-btn");
const stopMicButton = document.getElementById("stop-mic-btn");
const voiceStatus = document.getElementById("voice-status");

const voiceScreen = document.getElementById("voice-screen");
const voiceScreenStatus = document.getElementById("voice-screen-status");

const closeVoiceButton = document.getElementById("close-voice-btn");
const endVoiceButton = document.getElementById("voice-end-btn");
const muteVoiceButton = document.getElementById("voice-mute-btn");
const restartVoiceButton = document.getElementById("voice-restart-btn");

const API_URL = "https://speakup-ai-jzr7.onrender.com/chat";

let history = [];
const MAX_HISTORY_MESSAGES = 20;

let recognition = null;
let recognitionMode = null;
let recognitionStarting = false;

let voiceSessionActive = false;
let voiceMuted = false;
let waitingForAI = false;
let requestInProgress = false;
let recognitionRetryTimer = null;

let selectedVoice = null;

// =================================
// SPEECH RECOGNITION
// =================================

const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

if (SpeechRecognition) {
    recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
}

// =================================
// SELECT VOICE
// =================================

function selectVoice() {
    if (!("speechSynthesis" in window)) return;

    const voices = window.speechSynthesis.getVoices();

    const americanVoices = voices.filter(voice =>
        voice.lang &&
        voice.lang.toLowerCase() === "en-us"
    );

    const preferredNames = [
        "david",
        "guy",
        "christopher",
        "eric",
        "roger",
        "brian",
        "aaron",
        "andrew"
    ];

    selectedVoice =
        americanVoices.find(voice =>
            preferredNames.some(name =>
                voice.name.toLowerCase().includes(name)
            )
        ) ||
        americanVoices[0] ||
        voices.find(voice =>
            voice.lang &&
            voice.lang.toLowerCase().startsWith("en")
        ) ||
        null;
}

if ("speechSynthesis" in window) {
    selectVoice();
    window.speechSynthesis.onvoiceschanged = selectVoice;
}

// =================================
// FORMAT TEXT
// =================================

function formatAIReply(text) {
    return String(text || "")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/__(.*?)__/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/_(.*?)_/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/^#{1,6}\s*/gm, "")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

function prepareSpeechText(text) {
    return formatAIReply(text)
        .replace(/\n+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

// =================================
// DISPLAY MESSAGES
// =================================

function addMessage(message, sender) {
    const paragraph = document.createElement("p");

    const formatted =
        sender === "ai"
            ? formatAIReply(message)
            : message;

    paragraph.textContent =
        (sender === "user" ? "You: " : "AI Teacher: ") +
        formatted;

    paragraph.style.whiteSpace = "pre-wrap";
    paragraph.style.lineHeight = "1.8";
    paragraph.style.marginBottom = "16px";
    paragraph.style.overflowWrap = "anywhere";

    chatBox.appendChild(paragraph);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// =================================
// VOICE STATUS
// =================================

function setVoiceState(state, message) {
    if (!voiceScreen) return;

    voiceScreen.classList.remove(
        "listening",
        "speaking",
        "muted"
    );

    if (state) {
        voiceScreen.classList.add(state);
    }

    if (message && voiceScreenStatus) {
        voiceScreenStatus.textContent = message;
    }
}

function updateControls() {
    const busy =
        requestInProgress ||
        recognitionStarting ||
        recognitionMode !== null;

    sendButton.disabled = requestInProgress;
    micButton.disabled = busy && !voiceSessionActive;
    dictationButton.disabled = busy;
    stopMicButton.disabled = recognitionMode === null &&
        !recognitionStarting;
}

// =================================
// STOP RECOGNITION
// =================================

function stopRecognition() {
    clearTimeout(recognitionRetryTimer);

    recognitionMode = null;
    recognitionStarting = false;

    if (recognition) {
        try {
            recognition.abort();
        } catch (error) {
            console.log("Recognition stop:", error);
        }
    }

    updateControls();
}

// =================================
// OPEN VOICE SCREEN
// =================================

function openVoiceScreen() {
    if (!recognition) {
        voiceStatus.textContent =
            "Speech recognition is not supported. Try Chrome.";
        return;
    }

    voiceSessionActive = true;
    voiceMuted = false;
    waitingForAI = false;

    voiceScreen.hidden = false;
    document.body.style.overflow = "hidden";

    muteVoiceButton.textContent = "🎙";

    setVoiceState("", "Starting microphone...");

    startConversationListening();
}

// =================================
// CLOSE VOICE SCREEN
// =================================

function closeVoiceScreen() {
    voiceSessionActive = false;
    voiceMuted = false;
    waitingForAI = false;

    stopRecognition();

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    voiceScreen.hidden = true;
    document.body.style.overflow = "";

    setVoiceState("", "Ready to talk?");

    voiceStatus.textContent =
        "Your AI teacher is ready.";

    muteVoiceButton.textContent = "🎙";

    updateControls();
}

// =================================
// START CONVERSATION LISTENING
// =================================

function startConversationListening() {
    if (
        !voiceSessionActive ||
        voiceMuted ||
        waitingForAI ||
        requestInProgress ||
        !recognition
    ) {
        return;
    }

    if (recognitionMode !== null || recognitionStarting) {
        return;
    }

    clearTimeout(recognitionRetryTimer);

    recognitionMode = "conversation";
    recognitionStarting = true;

    updateControls();

    setVoiceState(
        "listening",
        "Listening... Speak English now."
    );

    voiceStatus.textContent =
        "Listening... Speak English now.";

    try {
        recognition.start();
    } catch (error) {
        recognitionStarting = false;
        recognitionMode = null;

        setVoiceState(
            "muted",
            "Could not start microphone. Tap restart."
        );

        voiceStatus.textContent =
            "Could not start microphone. Please try again.";

        updateControls();

        console.error("Microphone start error:", error);
    }
}

// =================================
// SPEAK AI RESPONSE
// =================================

function speakReply(text) {
    if (!("speechSynthesis" in window)) {
        finishAIConversation();
        return;
    }

    window.speechSynthesis.cancel();
    selectVoice();

    const naturalText = prepareSpeechText(text);

    if (!naturalText) {
        finishAIConversation();
        return;
    }

    const speech = new SpeechSynthesisUtterance(naturalText);

    speech.lang = "en-US";
    speech.rate = 1;
    speech.pitch = 0.95;
    speech.volume = 1;

    if (selectedVoice) {
        speech.voice = selectedVoice;
    }

    speech.onstart = function() {
        voiceStatus.textContent =
            "AI Teacher is speaking...";

        if (voiceSessionActive) {
            setVoiceState(
                "speaking",
                "AI Teacher is speaking..."
            );
        }
    };

    speech.onend = finishAIConversation;
    speech.onerror = finishAIConversation;

    window.speechSynthesis.speak(speech);
}

function finishAIConversation() {
    voiceStatus.textContent =
        "Your AI teacher is ready.";

    if (!voiceSessionActive) return;

    waitingForAI = false;

    if (voiceMuted) {
        setVoiceState("muted", "Microphone is off.");
        return;
    }

    setVoiceState("", "Your turn. Speak now.");

    recognitionRetryTimer = setTimeout(() => {
        startConversationListening();
    }, 500);
}

// =================================
// SEND MESSAGE TO AI
// =================================

async function sendMessage(messageOverride, speakResponse = false) {
    const message =
        typeof messageOverride === "string"
            ? messageOverride.trim()
            : userInput.value.trim();

    if (!message || requestInProgress) return;

    requestInProgress = true;
    waitingForAI = speakResponse;

    addMessage(message, "user");

    userInput.value = "";

    const loadingMessage = document.createElement("p");
    loadingMessage.textContent = "AI Teacher: Thinking...";
    chatBox.appendChild(loadingMessage);
    chatBox.scrollTop = chatBox.scrollHeight;

    updateControls();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                message: message,
                history: history
            }),
            signal: controller.signal
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "The server returned an error."
            );
        }

        if (!data.reply) {
            throw new Error("The AI returned an empty reply.");
        }

        addMessage(data.reply, "ai");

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

        if (speakResponse) {
            requestInProgress = false;
            updateControls();
            speakReply(data.reply);
        } else {
            waitingForAI = false;
        }

    } catch (error) {
        addMessage(
            error.name === "AbortError"
                ? "The connection took too long. Please try again."
                : "Sorry, I couldn't connect. Please try again.",
            "ai"
        );

        voiceStatus.textContent =
            error.name === "AbortError"
                ? "Connection timed out. Please try again."
                : "Connection failed. Please try again.";

        console.error("Chat error:", error);

        waitingForAI = false;

        if (speakResponse && voiceSessionActive && !voiceMuted) {
            setVoiceState("", "Connection failed. Try speaking again.");

            recognitionRetryTimer = setTimeout(() => {
                startConversationListening();
            }, 1000);
        }

    } finally {
        clearTimeout(timeout);

        requestInProgress = false;
        updateControls();
    }
}

// =================================
// START DICTATION
// =================================

function startListening(mode) {
    if (!recognition) {
        voiceStatus.textContent =
            "Speech recognition is not supported. Try Chrome.";
        return;
    }

    if (
        requestInProgress ||
        recognitionMode !== null ||
        recognitionStarting
    ) {
        return;
    }

    recognitionMode = mode;
    recognitionStarting = true;

    updateControls();

    voiceStatus.textContent =
        "Dictation is listening...";

    try {
        recognition.start();
    } catch (error) {
        recognitionMode = null;
        recognitionStarting = false;

        updateControls();

        voiceStatus.textContent =
            "Could not start microphone. Please try again.";

        console.error("Dictation error:", error);
    }
}

// =================================
// RECOGNITION EVENTS
// =================================

if (recognition) {

    recognition.onstart = function() {
        recognitionStarting = false;
        updateControls();

        if (recognitionMode === "conversation") {
            setVoiceState(
                "listening",
                "Listening... Speak English now."
            );
        }

        if (recognitionMode === "dictation") {
            voiceStatus.textContent =
                "Dictation is listening...";
        }
    };

    recognition.onresult = function(event) {
        const transcript =
            event.results[event.results.length - 1][0]
                .transcript.trim();

        if (!transcript) return;

        if (recognitionMode === "dictation") {
            userInput.value =
                userInput.value.trim()
                    ? userInput.value.trim() + " " + transcript
                    : transcript;

            voiceStatus.textContent =
                "Text added. Ready to send.";

            stopRecognition();
            return;
        }

        if (
            recognitionMode === "conversation" &&
            voiceSessionActive
        ) {
            recognitionMode = null;
            waitingForAI = true;

            setVoiceState("", "Sending your message...");
            voiceStatus.textContent = "Sending your message...";

            updateControls();

            sendMessage(transcript, true);
        }
    };

    recognition.onerror = function(event) {
        console.error("Speech recognition error:", event.error);

        recognitionStarting = false;

        if (event.error === "not-allowed" ||
            event.error === "service-not-allowed") {

            recognitionMode = null;

            voiceStatus.textContent =
                "Please allow microphone access in your browser.";

            if (voiceSessionActive) {
                voiceMuted = true;
                setVoiceState(
                    "muted",
                    "Please allow microphone access."
                );
            }

            updateControls();
            return;
        }

        if (event.error === "no-speech") {
            recognitionMode = null;
            updateControls();

            if (voiceSessionActive && !voiceMuted && !waitingForAI) {
                recognitionRetryTimer = setTimeout(
                    startConversationListening,
                    700
                );
            } else {
                voiceStatus.textContent =
                    "No speech detected. Try again.";
            }

            return;
        }

        recognitionMode = null;
        updateControls();

        voiceStatus.textContent =
            "Microphone error. Please try again.";

        if (voiceSessionActive) {
            setVoiceState(
                "muted",
                "Microphone error. Tap restart to try again."
            );
        }
    };

    recognition.onend = function() {
        recognitionStarting = false;

        if (recognitionMode === "dictation") {
            recognitionMode = null;
            updateControls();
            return;
        }

        if (
            recognitionMode === "conversation" &&
            voiceSessionActive &&
            !voiceMuted &&
            !waitingForAI
        ) {
            recognitionMode = null;
            updateControls();

            recognitionRetryTimer = setTimeout(
                startConversationListening,
                500
            );

            return;
        }

        if (!voiceSessionActive || voiceMuted) {
            recognitionMode = null;
        }

        updateControls();
    };
}

// =================================
// BUTTONS
// =================================

micButton.addEventListener("click", openVoiceScreen);

closeVoiceButton.addEventListener("click", closeVoiceScreen);
endVoiceButton.addEventListener("click", closeVoiceScreen);

muteVoiceButton.addEventListener("click", function() {
    if (!voiceSessionActive) return;

    if (!voiceMuted) {
        voiceMuted = true;
        stopRecognition();

        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }

        setVoiceState("muted", "Microphone is off.");
        voiceStatus.textContent = "Microphone is off.";
        muteVoiceButton.textContent = "🔇";

    } else {
        voiceMuted = false;
        muteVoiceButton.textContent = "🎙";

        setVoiceState("", "Starting microphone...");
        startConversationListening();
    }
});

restartVoiceButton.addEventListener("click", function() {
    if (!voiceSessionActive) return;

    voiceMuted = false;
    waitingForAI = false;

    muteVoiceButton.textContent = "🎙";

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    stopRecognition();

    setVoiceState("", "Restarting microphone...");

    recognitionRetryTimer = setTimeout(
        startConversationListening,
        500
    );
});

dictationButton.addEventListener("click", function() {
    startListening("dictation");
});

stopMicButton.addEventListener("click", function() {
    stopRecognition();

    voiceStatus.textContent = "Listening stopped.";

    if (voiceSessionActive) {
        voiceMuted = true;
        setVoiceState("muted", "Microphone is off.");
    }
});

sendButton.addEventListener("click", function() {
    sendMessage();
});

userInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendMessage();
    }
});

// =================================
// CLEANUP
// =================================

window.addEventListener("beforeunload", function() {
    stopRecognition();

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }
});

updateControls();
