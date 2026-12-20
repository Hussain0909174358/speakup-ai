
(function () {
  "use strict";

  const STORAGE_KEY = "speakUpLearningProgress";
  const $ = (id) => document.getElementById(id);

  function getProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
    } catch (error) {
      return {};
    }
  }

  function saveProgress(progress) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }

  function todayKey(date = new Date()) {
    return [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0")
    ].join("-");
  }

  function updateStreak(progress) {
    const today = todayKey();

    if (!Array.isArray(progress.learningDays)) {
      progress.learningDays = [];
    }

    if (!progress.learningDays.includes(today)) {
      progress.learningDays.push(today);
    }

    progress.learningDays = [...new Set(progress.learningDays)].sort();

    let streak = 0;
    const date = new Date();

    while (progress.learningDays.includes(todayKey(date))) {
      streak++;
      date.setDate(date.getDate() - 1);
    }

    progress.currentStreak = streak;
    progress.bestStreak = Math.max(
      Number(progress.bestStreak) || 0,
      streak
    );
  }

  function getBadges(progress) {
    const badges = [];
    const xp = Number(progress.xp) || 0;

    if (xp >= 10) badges.push("first-steps");
    if (xp >= 100) badges.push("fast-learner");
    if (xp >= 500) badges.push("english-star");

    if ((Number(progress.wordsLearned) || 0) >= 10) {
      badges.push("word-collector");
    }

    if ((Number(progress.corrections) || 0) >= 10) {
      badges.push("grammar-master");
    }

    if ((Number(progress.bestStreak) || 0) >= 3) {
      badges.push("three-day-streak");
    }

    if ((Number(progress.bestStreak) || 0) >= 7) {
      badges.push("week-warrior");
    }

    return badges;
  }

  function recordActivity(eventId, amount, reason) {
    if (!eventId || !Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return false;
    }

    const progress = getProgress();

    if (!Array.isArray(progress.xpEvents)) {
      progress.xpEvents = [];
    }

    if (progress.xpEvents.includes(String(eventId))) {
      return false;
    }

    progress.xp = (Number(progress.xp) || 0) + Number(amount);
    progress.lastXPReason = reason || "Learning activity";

    progress.xpEvents.push(String(eventId));

    // Keep a limited history to prevent unlimited storage growth.
    progress.xpEvents = progress.xpEvents.slice(-300);

    updateStreak(progress);
    progress.badges = getBadges(progress);

    saveProgress(progress);
    render();

    return true;
  }

  function awardXP(amount, reason, eventId) {
    return recordActivity(
      eventId,
      amount,
      reason
    );
  }

  function render() {
    const progress = getProgress();

    const xpElement = $("learning-xp");
    const streakElement = $("learning-streak");
    const badgesElement = $("learning-badges");

    if (xpElement) {
      xpElement.textContent = Number(progress.xp) || 0;
    }

    if (streakElement) {
      streakElement.textContent = Number(progress.currentStreak) || 0;
    }

    if (badgesElement) {
      const names = {
        "first-steps": "🌱 First Steps",
        "fast-learner": "⚡ Fast Learner",
        "english-star": "🌟 English Star",
        "word-collector": "📚 Word Collector",
        "grammar-master": "✍️ Grammar Master",
        "three-day-streak": "🔥 3-Day Streak",
        "week-warrior": "🏆 Week Warrior"
      };

      const badges = getBadges(progress);

      badgesElement.innerHTML = badges.length
        ? badges.map((badge) =>
            `<span class="achievement-badge">${names[badge]}</span>`
          ).join("")
        : "<p>Keep learning to earn your first badge!</p>";
    }
  }

  function addLearningUI() {
    const progressSection = $("progress");

    if (!progressSection || $("learning-achievements")) {
      return;
    }

    const section = document.createElement("section");
    section.id = "learning-achievements";
    section.className = "panel";

    section.innerHTML = `
      <div class="section-heading">
        <div>
          <span class="eyebrow">YOUR ACHIEVEMENTS</span>
          <h2>XP & Learning Streak</h2>
        </div>
        <span class="heading-icon">🏆</span>
      </div>

      <div class="progress-grid">
        <div class="progress-card">
          <span>⭐</span>
          <strong id="learning-xp">0</strong>
          <small>Experience Points (XP)</small>
        </div>

        <div class="progress-card">
          <span>🔥</span>
          <strong id="learning-streak">0</strong>
          <small>Current learning streak</small>
        </div>
      </div>

      <h3>My badges</h3>
      <div id="learning-badges" class="achievement-list"></div>
    `;

    progressSection.appendChild(section);
  }

  function addStyles() {
    if ($("learning-features-style")) return;

    const style = document.createElement("style");
    style.id = "learning-features-style";

    style.textContent = `
      .achievement-list {
        display: flex;
        flex-wrap: wrap;
        gap: 9px;
        margin-top: 12px;
      }

      .achievement-badge {
        display: inline-block;
        padding: 9px 12px;
        border-radius: 12px;
        background: rgba(127,104,247,.16);
        border: 1px solid rgba(160,145,255,.25);
        color: #e5deff;
        font-size: 12px;
      }
    `;

    document.head.appendChild(style);
  }

  window.SpeakUpLearning = {
    awardXP,
    recordActivity,
    render,
    getProgress
  };

  function initialize() {
    addLearningUI();
    addStyles();
    render();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
