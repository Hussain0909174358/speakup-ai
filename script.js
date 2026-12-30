
"use strict";

// =================================
// SPEAKUP AI - MAIN SCRIPT 2.0
// =================================

const API_URL = "https://speakup-ai-jzr7.onrender.com/chat";
const MAX_HISTORY_MESSAGES = 20;
const $ = (id) => document.getElementById(id);

const chatBox = $("chat-box");
const userInput = $("user-input");
const sendButton = $("send-btn");
const learningLevel = $("learning-level");

const micButton = $("mic-btn");
const dictationButton = $("dictation-btn");
const stopMicButton = $("stop-mic-btn");
const voiceStatus = $("voice-status");

const voiceScreen = $("voice-screen");
const voiceScreenStatus = $("voice-screen-status");

const closeVoiceButton = $("close-voice-btn");
const endVoiceButton = $("voice-end-btn");
const muteVoiceButton = $("voice-mute-btn");
const restartVoiceButton = $("voice-restart-btn");

// =================================
// SMART CORRECTION CONTROLS
// =================================

const correctionControls = document.createElement("div");
correctionControls.id = "smart-correction-controls";
correctionControls.style.cssText = `
    display:flex;
    flex-wrap:wrap;
    gap:10px;
    margin:12px 0;
`;

function createCorrectionButton(id, text) {
    const button = document.createElement("button");
    button.type = "button";
    button.id = id;
    button.textContent = text;
    button.style.cssText = `
        padding:10px 14px;
        border:1px solid rgba(130,110,255,.35);
        border-radius:10px;
        background:rgba(105,90,220,.15);
        color:inherit;
        cursor:pointer;
        font:inherit;
    `;
    correctionControls.appendChild(button);
    return button;
}

const feedbackButton = createCorrectionButton(
    "request-feedback-btn",
    "Request Feedback"
);

const endSessionButton = createCorrectionButton(
    "end-learning-session-btn",
    "End Learning Session"
);

if (sendButton && sendButton.parentElement) {
    sendButton.insertAdjacentElement("afterend", correctionControls);
}

if (!chatBox || !userInput || !sendButton) {
    console.error("SpeakUp AI: Required chat elements are missing.");
} else {
    initializeSpeakUp();
}

function initializeSpeakUp() {

    // =================================
    // APP STATE
    // =================================

    let history = [];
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
    // LEARNING PROGRESS
    // =================================

    const PROGRESS_KEY = "speakUpLearningProgress";

    const progressWords = $("progress-words");
    const progressCorrections = $("progress-corrections");
    const progressConversations = $("progress-conversations");
    const progressDays = $("progress-days");

    function getTodayDate() {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    }

    function createDefaultProgress() {
        return {
            wordsLearned: 0,
            corrections: 0,
            conversations: 0,
            learningDays: [],
            learnedVocabulary: [],
            recentConversations: [],
            xp: 0,
            currentStreak: 0,
            bestStreak: 0,
            badges: [],
            xpEvents: []
        };
    }

    function loadProgress() {
        try {
            const saved = localStorage.getItem(PROGRESS_KEY);
            if (!saved) return createDefaultProgress();

            const parsed = JSON.parse(saved) || {};

            return {
                ...createDefaultProgress(),
                ...parsed,
                wordsLearned: Math.max(0, Number(parsed.wordsLearned) || 0),
                corrections: Math.max(0, Number(parsed.corrections) || 0),
                conversations: Math.max(0, Number(parsed.conversations) || 0),
                learningDays: Array.isArray(parsed.learningDays)
                    ? [...new Set(parsed.learningDays.filter(date =>
                        typeof date === "string" &&
                        /^\d{4}-\d{2}-\d{2}$/.test(date)
                    ))]
                    : [],
                learnedVocabulary: Array.isArray(parsed.learnedVocabulary)
                    ? parsed.learnedVocabulary.filter(word => typeof word === "string")
                    : [],
                recentConversations: Array.isArray(parsed.recentConversations)
                    ? parsed.recentConversations.slice(0, 10)
                    : [],
                xp: Math.max(0, Number(parsed.xp) || 0),
                currentStreak: Math.max(0, Number(parsed.currentStreak) || 0),
                bestStreak: Math.max(0, Number(parsed.bestStreak) || 0),
                badges: Array.isArray(parsed.badges) ? parsed.badges : [],
                xpEvents: Array.isArray(parsed.xpEvents)
                    ? parsed.xpEvents.map(String).slice(-300)
                    : []
            };
        } catch (error) {
            console.error("Could not load learning progress:", error);
            return createDefaultProgress();
        }
    }

    let progress = loadProgress();

    function updateProgressDisplay() {
        if (progressWords) progressWords.textContent = progress.wordsLearned;
        if (progressCorrections) progressCorrections.textContent = progress.corrections;
        if (progressConversations) progressConversations.textContent = progress.conversations;
        if (progressDays) progressDays.textContent = progress.learningDays.length;
    }

    function saveProgress() {
        try {
            localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
        } catch (error) {
            console.error("Could not save learning progress:", error);
        }
        updateProgressDisplay();
    }

    function recordLearningDay() {
        const today = getTodayDate();
        if (!progress.learningDays.includes(today)) {
            progress.learningDays.push(today);
        }
        saveProgress();
    }

    updateProgressDisplay();

    // =================================
    // XP REWARDS
    // =================================

    function createActivityId() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return window.crypto.randomUUID();
        }

        return "activity-" + Date.now() + "-" +
            Math.random().toString(36).slice(2);
    }

    function awardLearningXP(amount, reason, eventId) {
        if (!window.SpeakUpLearning ||
            typeof window.SpeakUpLearning.awardXP !== "function") {
            console.warn("SpeakUpLearning is not ready. XP was not awarded.");
            return false;
        }

        const awarded = window.SpeakUpLearning.awardXP(
            amount,
            reason,
            eventId
        );

        progress = loadProgress();
        updateProgressDisplay();
        return awarded;
    }

    // =================================
    // DAILY ENGLISH CHALLENGE
    // =================================

    const challengeTitle = $("daily-challenge-title");
    const challengeQuestion = $("daily-challenge-question");
    const challengeAnswer = $("daily-challenge-answer");
    const challengeSubmit = $("daily-challenge-submit");
    const challengeStatus = $("daily-challenge-status");

    const CHALLENGE_COMPLETION_KEY = "speakUpDailyChallengeCompletion";

    const dailyChallenges = {
        beginner: [
            { title: "Introduce Yourself", question: "Write 4 to 5 sentences introducing yourself. Include your name, age, where you live, and what you like." },
            { title: "Describe Your Daily Routine", question: "Write 4 to 5 sentences about your daily routine. What do you do in the morning, afternoon, and evening?" },
            { title: "Talk About Your Family", question: "Write 4 to 5 sentences about your family. Describe the people in your family and what you enjoy doing together." },
            { title: "Your Favorite Food", question: "Write 4 to 5 sentences about your favorite food. Explain what it is and why you like it." },
            { title: "Describe Your Home", question: "Write 4 to 5 sentences describing your home. Mention the rooms and your favorite place in it." },
            { title: "Your Hobbies", question: "Write 4 to 5 sentences about your hobbies. Explain what you enjoy doing in your free time." },
            { title: "Talk About Your Best Friend", question: "Write 4 to 5 sentences describing your best friend and the things you like doing together." }
        ],
        intermediate: [
            { title: "A Memorable Experience", question: "Write a short paragraph about a memorable experience in your life. Explain what happened and why it was important to you." },
            { title: "Your Future Goals", question: "Write a paragraph about your future goals. Describe what you want to achieve and how you plan to achieve it." },
            { title: "Technology in Education", question: "Write a paragraph explaining how technology has changed education. Include at least one advantage and one disadvantage." },
            { title: "A Place You Want to Visit", question: "Describe a place you would like to visit. Explain why you chose it and what you would do there." },
            { title: "Learning from Mistakes", question: "Write a paragraph about why mistakes are important for learning. Include an example from your own experience." },
            { title: "Social Media", question: "Discuss the positive and negative effects of social media on students." },
            { title: "Healthy Lifestyle", question: "Explain what students can do to maintain a healthy lifestyle while studying." }
        ],
        advanced: [
            { title: "The Future of Artificial Intelligence", question: "Write a well-organized paragraph discussing how artificial intelligence may transform education and employment in the future. Support your ideas with examples." },
            { title: "The Importance of Critical Thinking", question: "Discuss why critical thinking is essential in modern society. Explain how people can develop this skill and apply it in everyday life." },
            { title: "Technology and Human Relationships", question: "Evaluate how modern technology influences human relationships. Consider both its benefits and its potential drawbacks." },
            { title: "Environmental Responsibility", question: "Argue whether individuals or governments should carry greater responsibility for protecting the environment. Support your position with reasons." },
            { title: "Education and Career Success", question: "Analyze the relationship between education and career success. Consider whether academic qualifications are always necessary for professional achievement." },
            { title: "The Role of Communication", question: "Explain how effective communication contributes to leadership and professional success. Include relevant examples." },
            { title: "A Changing World", question: "Discuss the most significant change taking place in the world today and evaluate its possible long-term consequences." }
        ]
    };

    function getDailyChallenge() {
        const challenges = dailyChallenges[getLearningLevel()] ||
            dailyChallenges.intermediate;

        const parts = getTodayDate().split("-").map(Number);
        const dateNumber = parts[0] * 10000 + parts[1] * 100 + parts[2];

        return challenges[dateNumber % challenges.length];
    }

    function updateDailyChallenge() {
        if (!challengeTitle || !challengeQuestion) return;

        const challenge = getDailyChallenge();
        challengeTitle.textContent = challenge.title;
        challengeQuestion.textContent = challenge.question;

        if (challengeAnswer) {
            challengeAnswer.value = "";
            challengeAnswer.disabled = false;
        }

        if (challengeSubmit) {
            challengeSubmit.disabled = false;
            challengeSubmit.textContent = "Submit My Answer";
        }

        if (challengeStatus) {
            challengeStatus.textContent =
                "Write your answer to complete today's challenge.";
        }

        try {
            const saved = JSON.parse(
                localStorage.getItem(CHALLENGE_COMPLETION_KEY) || "null"
            );

            if (saved &&
                saved.date === getTodayDate() &&
                saved.level === getLearningLevel()) {
                if (challengeSubmit) {
                    challengeSubmit.disabled = true;
                    challengeSubmit.textContent = "Challenge Completed";
                }
                if (challengeAnswer) challengeAnswer.disabled = true;
                if (challengeStatus) {
                    challengeStatus.textContent =
                        "Great work! You have already submitted today's challenge.";
                }
            }
        } catch (error) {
            console.error("Could not load challenge status:", error);
        }
    }

    // =================================
    // VOCABULARY EXTRACTION
    // =================================

    function extractVocabularyWords(reply) {
        const text = String(reply || "");

        if (!/\b(vocabulary|new words|words to learn|learn these words|word list|new vocabulary)\b/i.test(text)) {
            return [];
        }

        const words = [];

        for (const line of text.split(/\n/)) {
            const trimmed = line.trim();

            if (!/^(?:\d+[.)]\s+|[-•*]\s+)/.test(trimmed)) continue;

            let word = trimmed.replace(/^(?:\d+[.)]\s+|[-•*]\s+)/, "");
            word = word.split(/\s+[—–:]\s+/)[0];
            word = word.split(/\s+-\s+/)[0];
            word = word.split(/\s+\(/)[0];

            word = word
                .replace(/\*\*/g, "")
                .replace(/__/g, "")
                .replace(/[*_]/g, "")
                .replace(/[.!?]+$/, "")
                .trim();

            if (word && word.length <= 60 &&
                !/^(example|meaning|definition|sentence)\b/i.test(word)) {
                words.push(word);
            }
        }

        return words;
    }

    function countVocabularyItems(reply) {
        return extractVocabularyWords(reply).length;
    }

    function saveLearnedWords(reply) {
        const newWords = extractVocabularyWords(reply);

        if (!Array.isArray(progress.learnedVocabulary)) {
            progress.learnedVocabulary = [];
        }

        const existing = new Set(
            progress.learnedVocabulary.map(word => word.toLowerCase())
        );

        for (const word of newWords) {
            const normalized = word.toLowerCase();
            if (!existing.has(normalized)) {
                progress.learnedVocabulary.push(word);
                existing.add(normalized);
            }
        }
    }

    // =================================
    // GRAMMAR CORRECTIONS
    // =================================

    function containsGrammarCorrection(reply) {
        const patterns = [
            /\bcorrected sentence\b/i,
            /\bcorrect sentence\b/i,
            /\bthe correct form\b/i,
            /\byou should say\b/i,
            /\bthe correct way to say\b/i,
            /\binstead of\b/i,
            /\bgrammar correction\b/i,
            /\bgrammatical correction\b/i,
            /\byour sentence should be\b/i,
            /\ba more natural way to say\b/i
        ];

        return patterns.some(pattern => pattern.test(String(reply || "")));
    }

    // =================================
    // RECENT CONVERSATIONS
    // =================================

    function saveRecentConversation(question, answer) {
        if (!Array.isArray(progress.recentConversations)) {
            progress.recentConversations = [];
        }

        progress.recentConversations.unshift({
            question: String(question || ""),
            answer: String(answer || ""),
            date: new Date().toLocaleString()
        });

        progress.recentConversations =
            progress.recentConversations.slice(0, 10);
    }

    function recordSuccessfulLearning(question, reply) {
        progress.conversations++;
        progress.wordsLearned += countVocabularyItems(reply);

        saveLearnedWords(reply);

        if (containsGrammarCorrection(reply)) {
            progress.corrections++;
        }

        saveRecentConversation(question, reply);
        recordLearningDay();
        saveProgress();

        awardLearningXP(
            5,
            "Successful AI conversation",
            createActivityId()
        );
    }

    // =================================
    // PROGRESS DETAILS WINDOW
    // =================================

    let progressModal = null;

    function closeProgressModal() {
        if (progressModal) {
            progressModal.remove();
            progressModal = null;
        }

        document.body.style.overflow = "";
        document.removeEventListener("keydown", handleProgressEscape);
    }

    function handleProgressEscape(event) {
        if (event.key === "Escape" && progressModal) {
            closeProgressModal();
        }
    }

    function createProgressModal(title) {
        closeProgressModal();

        progressModal = document.createElement("div");
        progressModal.style.cssText = `
            position:fixed;
            inset:0;
            z-index:100000;
            background:rgba(0,0,0,.78);
            display:flex;
            align-items:center;
            justify-content:center;
            padding:16px;
            box-sizing:border-box;
        `;

        const panel = document.createElement("div");
        panel.style.cssText = `
            background:#fff;
            color:#222;
            width:100%;
            max-width:520px;
            max-height:80vh;
            overflow-y:auto;
            border-radius:14px;
            padding:20px;
            box-sizing:border-box;
        `;

        const header = document.createElement("div");
        header.style.cssText = `
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:12px;
            margin-bottom:20px;
        `;

        const heading = document.createElement("h2");
        heading.textContent = title;
        heading.style.cssText = "font-size:21px;margin:0;";

        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.textContent = "✕";
        closeButton.setAttribute("aria-label", "Close window");
        closeButton.style.cssText = `
            border:none;
            background:#eee;
            border-radius:8px;
            padding:9px 12px;
            font-size:17px;
            cursor:pointer;
        `;
        closeButton.addEventListener("click", closeProgressModal);

        header.appendChild(heading);
        header.appendChild(closeButton);
        panel.appendChild(header);
        progressModal.appendChild(panel);

        progressModal.addEventListener("click", event => {
            if (event.target === progressModal) closeProgressModal();
        });

        document.body.appendChild(progressModal);
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", handleProgressEscape);

        return panel;
    }

    function showLearnedWords() {
        const panel = createProgressModal("Words Learned");
        const words = progress.learnedVocabulary || [];

        if (!words.length) {
            const empty = document.createElement("p");
            empty.textContent = "New words you learn will appear here.";
            empty.style.textAlign = "center";
            panel.appendChild(empty);
            return;
        }

        const grid = document.createElement("div");
        grid.style.cssText = `
            display:grid;
            grid-template-columns:repeat(3,minmax(0,1fr));
            gap:10px;
        `;

        words.forEach((word, index) => {
            const item = document.createElement("div");
            item.style.cssText = `
                background:#f0f3f8;
                border-radius:8px;
                padding:12px 5px;
                text-align:center;
                font-size:14px;
                overflow-wrap:anywhere;
            `;
            item.textContent = `${index + 1}. ${word}`;
            grid.appendChild(item);
        });

        panel.appendChild(grid);
    }

    function showRecentConversations() {
        const panel = createProgressModal("Recent Conversations");
        const conversations = progress.recentConversations || [];

        if (!conversations.length) {
            const empty = document.createElement("p");
            empty.textContent = "Your recent conversations will appear here.";
            panel.appendChild(empty);
            return;
        }

        conversations.forEach((conversation, index) => {
            const item = document.createElement("div");
            item.style.cssText = `
                background:#f0f3f8;
                border-radius:9px;
                padding:12px;
                margin-bottom:12px;
                overflow-wrap:anywhere;
            `;

            const number = document.createElement("strong");
            number.textContent = `Conversation ${index + 1}`;

            const date = document.createElement("small");
            date.textContent = conversation.date || "";
            date.style.display = "block";
            date.style.margin = "5px 0 10px";
            date.style.color = "#666";

            const question = document.createElement("p");
            question.textContent = "You: " + (conversation.question || "");

            const answer = document.createElement("p");
            answer.textContent = "AI Teacher: " + (conversation.answer || "");
            answer.style.whiteSpace = "pre-wrap";

            item.append(number, date, question, answer);
            panel.appendChild(item);
        });
    }

    // =================================
    // CLICKABLE PROGRESS CARDS
    // =================================

    function makeProgressClickable(element, callback) {
        if (!element) return;

        element.style.cursor = "pointer";
        element.style.touchAction = "manipulation";
        element.setAttribute("role", "button");
        element.setAttribute("tabindex", "0");
        element.setAttribute("aria-label", "View details");

        element.addEventListener("click", event => {
            event.preventDefault();
            callback();
        });

        element.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                callback();
            }
        });
    }

    const wordsCard = progressWords
        ? progressWords.closest(".progress-card")
        : null;

    const conversationsCard = progressConversations
        ? progressConversations.closest(".progress-card")
        : null;

    makeProgressClickable(wordsCard, showLearnedWords);
    makeProgressClickable(conversationsCard, showRecentConversations);

    // =================================
    // LEARNING LEVEL
    // =================================

    const SAVED_LEVEL_KEY = "speakUpSelectedLevel";

    function loadSavedLearningLevel() {
        if (!learningLevel) return;

        try {
            const saved = localStorage.getItem(SAVED_LEVEL_KEY);
            if (["beginner", "intermediate", "advanced"].includes(saved)) {
                learningLevel.value = saved;
            }
        } catch (error) {
            console.error("Could not load saved learning level:", error);
        }
    }

    loadSavedLearningLevel();

    function getLearningLevel() {
        const level = learningLevel
            ? learningLevel.value
            : "intermediate";

        return ["beginner", "intermediate", "advanced"].includes(level)
            ? level
            : "intermediate";
    }

    if (learningLevel) {
        learningLevel.addEventListener("change", function() {
            try {
                localStorage.setItem(SAVED_LEVEL_KEY, learningLevel.value);
            } catch (error) {
                console.error("Could not save learning level:", error);
            }
            updateDailyChallenge();
        });
    }

    updateDailyChallenge();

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
    // VOICE SELECTION
    // =================================

    function selectVoice() {
        if (!("speechSynthesis" in window)) return;

        const voices = window.speechSynthesis.getVoices();

        const americanVoices = voices.filter(voice =>
            voice.lang && voice.lang.toLowerCase() === "en-us"
        );

        const preferredNames = [
            "david", "guy", "christopher", "eric",
            "roger", "brian", "aaron", "andrew"
        ];

        selectedVoice =
            americanVoices.find(voice =>
                preferredNames.some(name =>
                    voice.name.toLowerCase().includes(name)
                )
            ) ||
            americanVoices[0] ||
            voices.find(voice =>
                voice.lang && voice.lang.toLowerCase().startsWith("en")
            ) ||
            null;
    }

    if ("speechSynthesis" in window) {
        selectVoice();
        window.speechSynthesis.onvoiceschanged = selectVoice;
    }

    // =================================
    // TEXT FORMATTING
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

        const formatted = sender === "ai"
            ? formatAIReply(message)
            : String(message || "");

        paragraph.textContent =
            (sender === "user" ? "You: " : "AI Teacher: ") + formatted;

        paragraph.style.whiteSpace = "pre-wrap";
        paragraph.style.lineHeight = "1.8";
        paragraph.style.marginBottom = "16px";
        paragraph.style.overflowWrap = "anywhere";

        chatBox.appendChild(paragraph);
        chatBox.scrollTop = chatBox.scrollHeight;

        return paragraph;
    }

    // =================================
    // STATUS AND BUTTONS
    // =================================

    function setStatus(message) {
        if (voiceStatus) voiceStatus.textContent = message;
    }

    function setVoiceState(state, message) {
        if (!voiceScreen) return;

        voiceScreen.classList.remove("listening", "speaking", "muted");

        if (state) voiceScreen.classList.add(state);

        if (message && voiceScreenStatus) {
            voiceScreenStatus.textContent = message;
        }
    }

    function updateControls() {
        if (sendButton) sendButton.disabled = requestInProgress;
        if (feedbackButton) feedbackButton.disabled = requestInProgress;
        if (endSessionButton) endSessionButton.disabled = requestInProgress;

        const recognitionBusy =
            recognitionStarting || recognitionMode !== null;

        if (micButton) {
            micButton.disabled =
                requestInProgress ||
                (recognitionBusy && !voiceSessionActive);
        }

        if (dictationButton) {
            dictationButton.disabled =
                requestInProgress ||
                recognitionBusy ||
                voiceSessionActive;
        }

        if (stopMicButton) {
            stopMicButton.disabled = !recognitionBusy;
        }
    }

    // =================================
    // STOP RECOGNITION
    // =================================

    function stopRecognition() {
        clearTimeout(recognitionRetryTimer);
        recognitionRetryTimer = null;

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
            setStatus("Speech recognition is not supported. Try Chrome.");
            return;
        }

        if (!voiceScreen) return;

        voiceSessionActive = true;
        voiceMuted = false;
        waitingForAI = false;

        voiceScreen.hidden = false;
        document.body.style.overflow = "hidden";

        if (muteVoiceButton) muteVoiceButton.textContent = "🎙";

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

        if (voiceScreen) voiceScreen.hidden = true;

        document.body.style.overflow = "";

        setVoiceState("", "Ready to talk?");
        setStatus("Your AI teacher is ready.");

        if (muteVoiceButton) muteVoiceButton.textContent = "🎙";

        updateControls();
    }

    // =================================
    // CONVERSATION LISTENING
    // =================================

    function startConversationListening() {
        if (
            !voiceSessionActive ||
            voiceMuted ||
            waitingForAI ||
            requestInProgress ||
            !recognition
        ) return;

        if (recognitionMode !== null || recognitionStarting) return;

        clearTimeout(recognitionRetryTimer);

        recognitionMode = "conversation";
        recognitionStarting = true;

        updateControls();

        setVoiceState("listening", "Listening... Speak English now.");
        setStatus("Listening... Speak English now.");

        try {
            recognition.start();
        } catch (error) {
            recognitionStarting = false;
            recognitionMode = null;

            setVoiceState("muted", "Could not start microphone. Tap restart.");
            setStatus("Could not start microphone. Please try again.");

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

        if (selectedVoice) speech.voice = selectedVoice;

        speech.onstart = function() {
            setStatus("AI Teacher is speaking...");

            if (voiceSessionActive) {
                setVoiceState("speaking", "AI Teacher is speaking...");
            }
        };

        speech.onend = finishAIConversation;
        speech.onerror = finishAIConversation;

        window.speechSynthesis.speak(speech);
    }

    function finishAIConversation() {
        setStatus("Your AI teacher is ready.");

        if (!voiceSessionActive) return;

        waitingForAI = false;

        if (voiceMuted) {
            setVoiceState("muted", "Microphone is off.");
            return;
        }

        setVoiceState("", "Your turn. Speak now.");

        clearTimeout(recognitionRetryTimer);

        recognitionRetryTimer = setTimeout(() => {
            startConversationListening();
        }, 500);
    }

    // =================================
    // SEND MESSAGE TO AI
    // =================================

    async function sendMessage(
        messageOverride,
        speakResponse = false,
        options = {}
    ) {
        const message =
            typeof messageOverride === "string"
                ? messageOverride.trim()
                : userInput.value.trim();

        if (!message || requestInProgress) return false;

        const mode = options.mode || "conversation";
        const sessionEnded = options.sessionEnded === true;
        const addToHistory = options.addToHistory !== false;

        requestInProgress = true;
        waitingForAI = speakResponse;

        if (addToHistory) {
            addMessage(message, "user");
        }

        userInput.value = "";

        const loadingMessage = addMessage("Thinking...", "ai");
        updateControls();

        const controller = new AbortController();

        const timeout = setTimeout(() => {
            controller.abort();
        }, 30000);

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    message,
                    history,
                    level: getLearningLevel(),
                    mode,
                    sessionEnded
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

            loadingMessage.remove();
            addMessage(data.reply, "ai");

            // Feedback prompts and feedback replies are not added
            // to the student's conversation history.
            if (addToHistory) {
                history.push(
                    { role: "user", parts: [{ text: message }] },
                    { role: "model", parts: [{ text: data.reply }] }
                );

                if (history.length > MAX_HISTORY_MESSAGES) {
                    history = history.slice(-MAX_HISTORY_MESSAGES);
                }
            }

            // Feedback requests must not generate XP or fake conversations.
            if (options.recordLearning !== false) {
                recordSuccessfulLearning(message, data.reply);
            }

            if (options.clearHistoryAfterSuccess === true) {
                history = [];
            }

            if (speakResponse) {
                requestInProgress = false;
                updateControls();
                speakReply(data.reply);
            } else {
                waitingForAI = false;
            }

            return true;

        } catch (error) {
            loadingMessage.remove();

            const errorMessage =
                error.name === "AbortError"
                    ? "The connection took too long. Please try again."
                    : "Sorry, I couldn't connect. Please try again.";

            addMessage(errorMessage, "ai");

            setStatus(
                error.name === "AbortError"
                    ? "Connection timed out. Please try again."
                    : "Connection failed. Please try again."
            );

            console.error("Chat error:", error);
            waitingForAI = false;

            if (
                speakResponse &&
                voiceSessionActive &&
                !voiceMuted
            ) {
                setVoiceState("", "Connection failed. Try speaking again.");

                clearTimeout(recognitionRetryTimer);

                recognitionRetryTimer = setTimeout(() => {
                    startConversationListening();
                }, 1000);
            }

            return false;

        } finally {
            clearTimeout(timeout);
            requestInProgress = false;
            updateControls();
        }
    }

    // =================================
    // SMART CORRECTION EVENTS
    // =================================

    if (feedbackButton) {
        feedbackButton.addEventListener("click", async function() {
            if (requestInProgress) return;

            if (history.length === 0) {
                addMessage(
                    "Start a conversation first, then request feedback.",
                    "ai"
                );
                return;
            }

            await sendMessage(
                "Please review my conversation and give me feedback on my English.",
                false,
                {
                    mode: "feedback",
                    recordLearning: false,
                    addToHistory: false
                }
            );
        });
    }

    async function endLearningSession(closeVoiceAfter = false) {
        if (requestInProgress) return;

        if (history.length === 0) {
            addMessage(
                "There is no learning session to review yet.",
                "ai"
            );

            if (closeVoiceAfter) closeVoiceScreen();
            return;
        }

        if (voiceSessionActive) {
            waitingForAI = true;
            stopRecognition();

            if ("speechSynthesis" in window) {
                window.speechSynthesis.cancel();
            }

            setVoiceState("", "Preparing your learning summary...");
        }

        const success = await sendMessage(
            "Please end this learning session and give me my learning summary.",
            false,
            {
                mode: "feedback",
                sessionEnded: true,
                recordLearning: false,
                addToHistory: false,
                clearHistoryAfterSuccess: true
            }
        );

        if (success) {
            setStatus("Your learning session has ended.");

            if (closeVoiceAfter) {
                closeVoiceScreen();
            } else if (voiceSessionActive) {
                setVoiceState("", "Your learning session has ended.");
            }
        } else if (voiceSessionActive) {
            waitingForAI = false;
            setVoiceState("", "Could not end session. Please try again.");
        }
    }

    if (endSessionButton) {
        endSessionButton.addEventListener("click", function() {
            endLearningSession(false);
        });
    }

    // =================================
    // DICTATION
    // =================================

    function startListening(mode) {
        if (!recognition) {
            setStatus("Speech recognition is not supported. Try Chrome.");
            return;
        }

        if (
            requestInProgress ||
            recognitionMode !== null ||
            recognitionStarting ||
            voiceSessionActive
        ) return;

        recognitionMode = mode;
        recognitionStarting = true;

        updateControls();
        setStatus("Dictation is listening...");

        try {
            recognition.start();
        } catch (error) {
            recognitionMode = null;
            recognitionStarting = false;

            updateControls();
            setStatus("Could not start microphone. Please try again.");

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
                setVoiceState("listening", "Listening... Speak English now.");
            }

            if (recognitionMode === "dictation") {
                setStatus("Dictation is listening...");
            }
        };

        recognition.onresult = function(event) {
            const transcript =
                event.results[event.results.length - 1][0].transcript.trim();

            if (!transcript) return;

            if (recognitionMode === "dictation") {
                userInput.value = userInput.value.trim()
                    ? userInput.value.trim() + " " + transcript
                    : transcript;

                setStatus("Text added. Ready to send.");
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
                setStatus("Sending your message...");

                updateControls();
                sendMessage(transcript, true);
            }
        };

        recognition.onerror = function(event) {
            console.error("Speech recognition error:", event.error);
            recognitionStarting = false;

            if (
                event.error === "not-allowed" ||
                event.error === "service-not-allowed"
            ) {
                recognitionMode = null;
                setStatus("Please allow microphone access in your browser.");

                if (voiceSessionActive) {
                    voiceMuted = true;
                    setVoiceState("muted", "Please allow microphone access.");
                }

                updateControls();
                return;
            }

            if (event.error === "no-speech") {
                recognitionMode = null;
                updateControls();

                if (
                    voiceSessionActive &&
                    !voiceMuted &&
                    !waitingForAI
                ) {
                    clearTimeout(recognitionRetryTimer);

                    recognitionRetryTimer = setTimeout(
                        startConversationListening,
                        700
                    );
                } else {
                    setStatus("No speech detected. Try again.");
                }

                return;
            }

            recognitionMode = null;
            updateControls();

            setStatus("Microphone error. Please try again.");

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

                clearTimeout(recognitionRetryTimer);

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
    // BUTTON EVENTS
    // =================================

    if (micButton) {
        micButton.addEventListener("click", openVoiceScreen);
    }

    if (closeVoiceButton) {
        closeVoiceButton.addEventListener("click", closeVoiceScreen);
    }

    // End voice button now requests a session summary.
    if (endVoiceButton) {
        endVoiceButton.addEventListener("click", function() {
            endLearningSession(true);
        });
    }

    if (muteVoiceButton) {
        muteVoiceButton.addEventListener("click", function() {
            if (!voiceSessionActive) return;

            if (!voiceMuted) {
                voiceMuted = true;
                stopRecognition();

                if ("speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                }

                setVoiceState("muted", "Microphone is off.");
                setStatus("Microphone is off.");
                muteVoiceButton.textContent = "🔇";

            } else {
                voiceMuted = false;
                muteVoiceButton.textContent = "🎙";

                setVoiceState("", "Starting microphone...");
                startConversationListening();
            }
        });
    }

    if (restartVoiceButton) {
        restartVoiceButton.addEventListener("click", function() {
            if (!voiceSessionActive) return;

            voiceMuted = false;
            waitingForAI = false;

            if (muteVoiceButton) {
                muteVoiceButton.textContent = "🎙";
            }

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
    }

    if (dictationButton) {
        dictationButton.addEventListener("click", function() {
            startListening("dictation");
        });
    }

    if (stopMicButton) {
        stopMicButton.addEventListener("click", function() {
            stopRecognition();
            setStatus("Listening stopped.");

            if (voiceSessionActive) {
                voiceMuted = true;
                setVoiceState("muted", "Microphone is off.");
            }
        });
    }

    if (sendButton) {
        sendButton.addEventListener("click", function() {
            sendMessage();
        });
    }

    userInput.addEventListener("keydown", function(event) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    });

    // =================================
    // DAILY CHALLENGE SUBMISSION
    // =================================

    if (challengeSubmit && challengeAnswer) {
        challengeSubmit.addEventListener("click", async function() {
            const answer = challengeAnswer.value.trim();

            if (!answer) {
                if (challengeStatus) {
                    challengeStatus.textContent =
                        "Please write your answer before submitting.";
                }
                challengeAnswer.focus();
                return;
            }

            if (requestInProgress) {
                if (challengeStatus) {
                    challengeStatus.textContent =
                        "Please wait for the current AI response.";
                }
                return;
            }

            const challenge = getDailyChallenge();

            const challengeMessage =
                "I am completing today's Daily English Challenge.\n\n" +
                "Challenge: " + challenge.title + "\n" +
                "Task: " + challenge.question + "\n\n" +
                "My answer:\n" + answer + "\n\n" +
                "Please evaluate my answer as my English teacher. " +
                "Correct my grammar and vocabulary mistakes, explain the corrections simply, " +
                "and give me a short encouraging comment. " +
                "Please do not write a completely new answer instead of reviewing mine.";

            challengeSubmit.disabled = true;
            challengeSubmit.textContent = "Submitting...";

            if (challengeStatus) {
                challengeStatus.textContent =
                    "Sending your answer to your AI teacher...";
            }

            const success = await sendMessage(challengeMessage, false);

            if (success) {
                try {
                    const completion = {
                        date: getTodayDate(),
                        level: getLearningLevel()
                    };

                    localStorage.setItem(
                        CHALLENGE_COMPLETION_KEY,
                        JSON.stringify(completion)
                    );

                    awardLearningXP(
                        20,
                        "Daily English Challenge completed",
                        "daily-challenge-" +
                        completion.date + "-" + completion.level
                    );

                    challengeSubmit.disabled = true;
                    challengeSubmit.textContent = "Challenge Completed";

                    if (challengeStatus) {
                        challengeStatus.textContent =
                            "Well done! Your answer has been reviewed. You earned 20 bonus XP!";
                    }

                    challengeAnswer.disabled = true;

                } catch (error) {
                    console.error("Could not save challenge completion:", error);
                    challengeSubmit.disabled = false;
                    challengeSubmit.textContent = "Submit My Answer";
                }
            } else {
                challengeSubmit.disabled = false;
                challengeSubmit.textContent = "Try Again";

                if (challengeStatus) {
                    challengeStatus.textContent =
                        "Your answer could not be submitted. Please try again.";
                }
            }
        });
    }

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

    console.log("SpeakUp AI Smart Correction 2.0 loaded successfully.");
}
