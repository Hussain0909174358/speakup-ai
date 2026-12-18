
/* SpeakUp AI - Separate screens + fixed bottom navigation */
(function () {
  "use strict";

  function setupScreens() {
    const main = document.querySelector("main#home") || document.querySelector("main");
    if (!main || document.getElementById("bottom-nav")) return;

    const hero = main.querySelector(".hero");
    const sectionGrid = main.querySelector(".section-grid");
    const challenge = document.getElementById("challenge");
    const teacher = document.getElementById("teacher");
    const progress = document.getElementById("progress");
    const profile = document.getElementById("profile");
    const footer = main.querySelector("footer");

    if (!hero || !sectionGrid || !challenge || !teacher || !progress || !profile) {
      console.error("SpeakUp AI: Some screen elements are missing.");
      return;
    }

    const levelPanel = sectionGrid.querySelector(".level-panel");
    const quickPanel = sectionGrid.querySelector(".quick-panel");

    const screens = {};

    ["home", "teacher", "challenge", "progress", "profile"].forEach(function (name) {
      const screen = document.createElement("section");
      screen.className = "app-screen";
      screen.id = "screen-" + name;
      screen.dataset.screenPanel = name;
      screen.hidden = true;
      screens[name] = screen;
    });

    // Move existing sections without deleting their original elements.
    screens.home.appendChild(hero);

    if (quickPanel) screens.home.appendChild(quickPanel);
    if (footer) screens.home.appendChild(footer);

    screens.teacher.appendChild(teacher);
    screens.challenge.appendChild(challenge);
    screens.progress.appendChild(progress);

    if (levelPanel) screens.profile.appendChild(levelPanel);
    screens.profile.appendChild(profile);

    sectionGrid.remove();

    main.replaceChildren(
      screens.home,
      screens.teacher,
      screens.challenge,
      screens.progress,
      screens.profile
    );

    // Hide the old navigation.
    const oldNav = document.querySelector(".main-nav");
    if (oldNav) oldNav.hidden = true;

    // Create the new bottom navigation.
    const nav = document.createElement("nav");
    nav.id = "bottom-nav";
    nav.setAttribute("aria-label", "Main navigation");

    nav.innerHTML = `
      <button type="button" class="bottom-nav-item active" data-screen="home">
        <span class="nav-icon">⌂</span>
        <span class="nav-label" data-en="Home" data-ar="الرئيسية">Home</span>
      </button>

      <button type="button" class="bottom-nav-item" data-screen="teacher">
        <span class="nav-icon">✦</span>
        <span class="nav-label" data-en="AI Teacher" data-ar="المعلم الذكي">AI Teacher</span>
      </button>

      <button type="button" class="bottom-nav-item" data-screen="challenge">
        <span class="nav-icon">✓</span>
        <span class="nav-label" data-en="Challenge" data-ar="التحدي اليومي">Challenge</span>
      </button>

      <button type="button" class="bottom-nav-item" data-screen="progress">
        <span class="nav-icon">▥</span>
        <span class="nav-label" data-en="Progress" data-ar="تقدمي">Progress</span>
      </button>

      <button type="button" class="bottom-nav-item" data-screen="profile">
        <span class="nav-icon">◎</span>
        <span class="nav-label" data-en="Profile" data-ar="حسابي">Profile</span>
      </button>
    `;

    document.body.appendChild(nav);

    function currentLanguage() {
      return (document.documentElement.lang || "en")
        .toLowerCase()
        .startsWith("ar") ? "ar" : "en";
    }

    function updateNavLanguage() {
      const lang = currentLanguage();

      nav.querySelectorAll(".nav-label").forEach(function (label) {
        label.textContent = label.dataset[lang] || label.dataset.en;
      });

      nav.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    }

    function showScreen(name) {
      if (!screens[name]) return;

      Object.keys(screens).forEach(function (key) {
        screens[key].hidden = key !== name;
        screens[key].classList.toggle("active-screen", key === name);
      });

      nav.querySelectorAll(".bottom-nav-item").forEach(function (button) {
        const active = button.dataset.screen === name;

        button.classList.toggle("active", active);

        if (active) {
          button.setAttribute("aria-current", "page");
        } else {
          button.removeAttribute("aria-current");
        }
      });

      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    nav.addEventListener("click", function (event) {
      const button = event.target.closest("button[data-screen]");

      if (button) {
        showScreen(button.dataset.screen);
      }
    });

    // Handle links to the different screens.
    document.addEventListener("click", function (event) {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;

      const target = link.getAttribute("href").slice(1);

      const mapping = {
        home: "home",
        teacher: "teacher",
        challenge: "challenge",
        progress: "progress",
        profile: "profile"
      };

      if (mapping[target]) {
        event.preventDefault();
        showScreen(mapping[target]);
      }
    });

    // Update navigation when the language changes.
    const languageButton = document.getElementById("language-toggle");

    if (languageButton) {
      languageButton.addEventListener("click", function () {
        setTimeout(updateNavLanguage, 0);
      });
    }

    new MutationObserver(updateNavLanguage).observe(
      document.documentElement,
      {
        attributes: true,
        attributeFilter: ["lang"]
      }
    );

    // Navigation design.
    const style = document.createElement("style");
    style.id = "speakup-screen-navigation-style";

    style.textContent = `
      main#home {
        padding-bottom: 104px !important;
      }

      .app-screen {
        width: 100%;
        min-height: 55vh;
        animation: speakupScreenIn .18s ease-out;
      }

      .app-screen[hidden] {
        display: none !important;
      }

      #bottom-nav {
        position: fixed;
        z-index: 9990;
        left: 0;
        right: 0;
        bottom: 0;
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 2px;
        padding: 8px max(8px, env(safe-area-inset-left))
          calc(8px + env(safe-area-inset-bottom))
          max(8px, env(safe-area-inset-right));
        background: rgba(11,16,32,.97);
        border-top: 1px solid rgba(255,255,255,.12);
        box-shadow: 0 -8px 28px rgba(0,0,0,.22);
        backdrop-filter: blur(14px);
      }

      .bottom-nav-item {
        min-width: 0;
        min-height: 56px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        border: 0;
        border-radius: 12px;
        color: #aeb9d2;
        background: transparent;
        font: inherit;
        cursor: pointer;
        touch-action: manipulation;
      }

      .bottom-nav-item.active {
        color: #fff;
        background: rgba(105,130,255,.2);
      }

      .bottom-nav-item .nav-icon {
        font-size: 21px;
        line-height: 1.1;
      }

      .bottom-nav-item .nav-label {
        font-size: 10px;
        line-height: 1.2;
        white-space: nowrap;
      }

      body.rtl #bottom-nav {
        direction: rtl;
      }

      @keyframes speakupScreenIn {
        from {
          opacity: .75;
          transform: translateY(4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @media (min-width: 760px) {
        #bottom-nav {
          left: 50%;
          right: auto;
          transform: translateX(-50%);
          width: min(620px, calc(100% - 32px));
          border: 1px solid rgba(255,255,255,.12);
          border-bottom: 0;
          border-radius: 18px 18px 0 0;
        }
      }

      @media (max-width: 380px) {
        .bottom-nav-item .nav-label {
          font-size: 9px;
        }

        .bottom-nav-item {
          min-height: 52px;
        }
      }
    `;

    document.head.appendChild(style);

    updateNavLanguage();
    showScreen("home");

    console.log("SpeakUp AI navigation is ready.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setupScreens, { once: true });
  } else {
    setupScreens();
  }
})();
