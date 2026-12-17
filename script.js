
const chatBox = document.getElementById("chat-box");
const userInput = document.getElementById("user-input");
const sendButton = document.getElementById("send-btn");

const micButton = document.getElementById("mic-btn");
const dictationButton = document.getElementById("dictation-btn");
const stopMicButton = document.getElementById("stop-mic-btn");
const voiceStatus = document.getElementById("voice-status");

const voiceScreen = document.getElementById("voice-screen");
const voiceOrb = document.getElementById("voice-orb");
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
let selectedVoice = null;

let voiceSessionActive = false;
let voiceMuted = false;
let waitingForAI = false;
let recognitionStarting = false;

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
// SELECT MALE AMERICAN VOICE
// =================================

function selectMaleVoice() {
    if (!("speechSynthesis" in window)) {
        return;
    }

    const voices = window.speechSynthesis.getVoices();

    const americanVoices = voices.filter(voice =>
        voice.lang &&
        voice.lang.toLowerCase().startsWith("en-us")
    );

    const maleVoiceNames = [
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
            maleVoiceNames.some(name =>
                voice.name.toLowerCase().includes(name)
            )
        ) ||
        americanVoices.find(voice =>
            /male|masculine/i.test(voice.name)
        ) ||
        americanVoices[0] ||
        voices.find(voice =>
            voice.lang &&
            voice.lang.toLowerCase().startsWith("en")
        ) ||
        null;
}

if ("speechSynthesis" in window) {
    selectMaleVoice();

    window.speechSynthesis.onvoiceschanged =
        selectMaleVoice;
}

// =================================
// FORMAT AI REPLIES
// =================================

function formatAIReply(text) {
    return text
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
    return text
        .replace(/\*\*/g, "")
        .replace(/\*/g, "")
        .replace(/__/g, "")
        .replace(/`/g, "")
        .replace(/^#{1,6}\s*/gm, "")
        .replace(/\n+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

// =================================
// DISPLAY MESSAGES
// =================================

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
    paragraph.style.lineHeight = "1.8";
    paragraph.style.marginBottom = "16px";
    paragraph.style.overflowWrap = "anywhere";

    chatBox.appendChild(paragraph);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// =================================
// VOICE SCREEN STATUS
// =================================

function setVoiceState(state, message) {
    if (!voiceScreen) {
        return;
    }

    voiceScreen.classList.remove(
        "listening",
        "speaking",
        "muted"
    );

    if (state) {
        voiceScreen.classList.add(state);
    }

    if (message) {
        voiceScreenStatus.textContent = message;
    }
}

// =================================
// START VOICE CONVERSATION SCREEN
// =================================

function openVoiceScreen() {
    voiceSessionActive = true;
    voiceMuted = false;
    waitingForAI = false;

    voiceScreen.hidden = false;

    document.body.style.overflow = "hidden";

    setVoiceState(
        "",
        "Connecting to your AI teacher..."
    );

    startConversationListening();
}

// =================================
// CLOSE VOICE CONVERSATION
// =================================

function closeVoiceScreen() {
    voiceSessionActive = false;
    voiceMuted = false;
    waitingForAI = false;
    recognitionStarting = false;

    if (recognition) {
        recognitionMode = null;

        try {
            recognition.stop();
        } catch (error) {
            console.log(error);
        }
    }

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    voiceScreen.hidden = true;

    document.body.style.overflow = "";

    setVoiceState("", "Ready to talk?");

    voiceStatus.textContent =
        "Your AI teacher is ready.";

    resetListening();
}

// =================================
// START CONVERSATION LISTENING
// =================================

function startConversationListening() {
    if (!voiceSessionActive || voiceMuted || waitingForAI) {
        return;
    }

    if (!recognition) {
        setVoiceState(
            "muted",
            "Speech recognition is not supported. Try Chrome."
        );

        voiceStatus.textContent =
            "Speech recognition is not supported. Try Chrome.";

        return;
    }

    if (recognitionMode !== null || recognitionStarting) {
        return;
    }

    recognitionMode = "conversation";
    recognitionStarting = true;

    micButton.disabled = true;
    dictationButton.disabled = true;
    stopMicButton.disabled = false;

    muteVoiceButton.disabled = false;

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
            "Could not start microphone. Try again."
        );

        voiceStatus.textContent =
            "Could not start microphone. Try again.";

        console.error("Microphone Error:", error);
    }
}

// =================================
// SPEAK AI RESPONSE
// =================================

function speakReply(text) {
    if (!("speechSynthesis" in window)) {
        voiceStatus.textContent =
            "Voice playback is not supported.";

        if (voiceSessionActive && !voiceMuted) {
            waitingForAI = false;
            startConversationListening();
        }

        return;
    }

    window.speechSynthesis.cancel();

    selectMaleVoice();

    const naturalText = prepareSpeechText(text);

    if (!naturalText) {
        waitingForAI = false;

        if (voiceSessionActive && !voiceMuted) {
            startConversationListening();
        }

        return;
    }

    const speech =
        new SpeechSynthesisUtterance(naturalText);

    speech.lang = "en-US";
    speech.rate = 1.0;
    speech.pitch = 0.9;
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

    speech.onend = function() {
        voiceStatus.textContent =
            "Your AI teacher is ready.";

        if (voiceSessionActive) {
            waitingForAI = false;

            if (!voiceMuted) {
                setVoiceState(
                    "",
                    "Your turn. Speak now."
                );

                setTimeout(() => {
                    startConversationListening();
                }, 350);
            } else {
                setVoiceState(
                    "muted",
                    "Microphone is off."
                );
            }
        }
    };

    speech.onerror = function() {
        voiceStatus.textContent =
            "Voice playback failed.";

        if (voiceSessionActive) {
            waitingForAI = false;

            if (!voiceMuted) {
                setVoiceState(
                    "",
                    "Your turn. Speak now."
                );

                setTimeout(() => {
                    startConversationListening();
                }, 500);
            }
        }
    };

    window.speechSynthesis.speak(speech);
}

// =================================
// SEND MESSAGE TO AI
// =================================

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
            throw new Error(
                "The AI returned an empty reply."
            );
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

        if (speakResponse && voiceSessionActive) {
            waitingForAI = false;

            if (!voiceMuted) {
                setVoiceState(
                    "",
                    "Please try speaking again."
                );

                setTimeout(() => {
                    startConversationListening();
                }, 800);
            }
        }

    } finally {
        sendButton.disabled = false;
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

    if (sendButton.disabled) {
        return;
    }

    if (recognitionMode !== null || recognitionStarting) {
        return;
    }

    recognitionMode = mode;
    recognitionStarting = true;

    micButton.disabled = true;
    dictationButton.disabled = true;
    stopMicButton.disabled = false;

    voiceStatus.textContent =
        "Dictation is listening...";

    try {
        recognition.start();
    } catch (error) {
        recognitionStarting = false;
        resetListening();

        voiceStatus.textContent =
            "Could not start microphone. Try again.";

        console.error("Microphone Error:", error);
    }
}

// =================================
// SPEECH RECOGNITION EVENTS
// =================================

if (recognition) {

    recognition.onstart = function() {
        recognitionStarting = false;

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
            event.results[event.results.length - 1][0].transcript.trim();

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

        if (
            recognitionMode === "conversation" &&
            voiceSessionActive
        ) {
            waitingForAI = true;

            setVoiceState(
                "",
                "Sending your message..."
            );

            voiceStatus.textContent =
                "Sending your message...";

            recognitionMode = null;

            sendMessage(transcript, true);
        }
    };

    recognition.onerror = function(event) {
        console.error(
            "Speech Recognition Error:",
            event.error
        );

        recognitionStarting = false;

        if (event.error === "not-allowed") {
            voiceStatus.textContent =
                "Please allow microphone access.";

            if (voiceSessionActive) {
                voiceMuted = true;

                setVoiceState(
                    "muted",
                    "Please allow microphone access."
                );
            }

            resetListening();
            return;
        }

        if (event.error === "no-speech") {
            if (
                voiceSessionActive &&
                !voiceMuted &&
                !waitingForAI
            ) {
                recognitionMode = null;

                setTimeout(() => {
                    startConversationListening();
                }, 500);
            } else {
                resetListening();
            }

            return;
        }

        voiceStatus.textContent =
            "Microphone error. Please try again.";

        if (voiceSessionActive) {
            setVoiceState(
                "muted",
                "Microphone error. Tap the microphone to retry."
            );
        }

        resetListening();
    };

    recognition.onend = function() {
        recognitionStarting = false;

        if (recognitionMode === "dictation") {
            resetListening();
            return;
        }

        if (
            voiceSessionActive &&
            !voiceMuted &&
            !waitingForAI &&
            recognitionMode === "conversation"
        ) {
            recognitionMode = null;

            setTimeout(() => {
                startConversationListening();
            }, 500);

            return;
        }

        if (!voiceSessionActive) {
            resetListening();
        }

        if (voiceMuted) {
            recognitionMode = null;
            resetListening();
        }
    };
}

// =================================
// RESET MICROPHONE CONTROLS
// =================================

function resetListening() {
    if (recognitionMode !== "conversation") {
        recognitionMode = null;
    }

    recognitionStarting = false;

    micButton.disabled = false;
    dictationButton.disabled = false;
    stopMicButton.disabled = true;
}

// =================================
// VOICE SCREEN BUTTONS
// =================================

// Open voice conversation
micButton.addEventListener("click", function() {
    openVoiceScreen();
});

// Close voice conversation
closeVoiceButton.addEventListener("click", function() {
    closeVoiceScreen();
});

// End voice conversation
endVoiceButton.addEventListener("click", function() {
    closeVoiceScreen();
});

// Mute / unmute microphone
muteVoiceButton.addEventListener("click", function() {
    if (!voiceSessionActive) {
        return;
    }

    if (!voiceMuted) {
        voiceMuted = true;

        if (recognition) {
            recognitionMode = null;

            try {
                recognition.stop();
            } catch (error) {
                console.log(error);
            }
        }

        setVoiceState(
            "muted",
            "Microphone is off."
        );

        voiceStatus.textContent =
            "Microphone is off.";

        muteVoiceButton.textContent = "🔇";

    } else {
        voiceMuted = false;

        muteVoiceButton.textContent = "🎙";

        setVoiceState(
            "",
            "Starting microphone..."
        );

        startConversationListening();
    }
});

// Restart listening
restartVoiceButton.addEventListener("click", function() {
    if (!voiceSessionActive) {
        return;
    }

    voiceMuted = false;
    waitingForAI = false;

    muteVoiceButton.textContent = "🎙";

    if (recognition) {
        recognitionMode = null;

        try {
            recognition.stop();
        } catch (error) {
            console.log(error);
        }
    }

    setVoiceState(
        "",
        "Restarting microphone..."
    );

    setTimeout(() => {
        startConversationListening();
    }, 400);
});

// =================================
// DICTATION BUTTON
// =================================

dictationButton.addEventListener("click", function() {
    startListening("dictation");
});

// Stop dictation / listening
stopMicButton.addEventListener("click", function() {
    if (recognition) {
        recognitionMode = null;

        try {
            recognition.stop();
        } catch (error) {
            console.log(error);
        }
    }

    resetListening();

    voiceStatus.textContent =
        "Listening stopped.";
});

// =================================
// SEND BUTTON
// =================================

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

// =================================
// CLEANUP
// =================================

window.addEventListener("beforeunload", function() {
    if (recognition) {
        try {
            recognition.stop();
        } catch (error) {
            console.log(error);
        }
    }

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }
});
