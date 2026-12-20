
/* SpeakUp AI bilingual interface + optional Firebase accounts */
(() => {
  'use strict';

  const $ = id => document.getElementById(id);

  const translations = {
    en: {
      tagline: 'YOUR PERSONAL ENGLISH COACH',
      online: 'Online',
      account: 'Account',
      navHome: 'Home',
      navTeacher: 'AI Teacher',
      navChallenge: 'Daily Challenge',
      navProgress: 'My Progress',
      navProfile: 'Profile',
      eyebrow: 'LEARN AT YOUR OWN PACE',
      heroTitle: 'Speak English with confidence.',
      heroText: 'Practice a little every day with your personal AI English teacher.',
      startLearning: 'Start learning',
      yourLevel: 'YOUR LEVEL',
      chooseLevel: 'Choose your level',
      englishLevel: 'English level',
      levelHelp: 'Your teacher adapts vocabulary, grammar and conversations to your level.',
      takeTest: 'Take the placement test →',
      quickPractice: 'QUICK PRACTICE',
      readyToPractice: 'Ready to practice?',
      quickText: 'Chat, speak, or dictate a message. Your teacher is ready whenever you are.',
      textChat: 'Text chat',
      voiceChat: 'Voice chat',
      dailyPractice: 'DAILY PRACTICE',
      dailyChallenge: 'Daily English Challenge',
      challengeIntro: 'One small task a day makes a real difference.',
      todaysTask: "TODAY'S TASK",
      answerPlaceholder: 'Write your answer in English...',
      submitAnswer: 'Submit my answer',
      challengeStatus: "Write your answer to complete today's challenge.",
      practiceTogether: 'PRACTICE TOGETHER',
      aiTeacher: 'AI English Teacher',
      teacherSub: 'Ask questions, learn vocabulary and improve your grammar.',
      messagePlaceholder: 'Message your AI teacher...',
      stopListening: 'Stop listening',
      teacherReady: 'Your AI teacher is ready.',
      yourJourney: 'YOUR JOURNEY',
      learningProgress: 'My learning progress',
      progressSub: 'Every practice session moves you forward.',
      wordsLearned: 'Words learned',
      grammarCorrections: 'Grammar corrections',
      messagesSent: 'Messages sent',
      learningDays: 'Learning days',
      yourAccount: 'YOUR ACCOUNT',
      profileTitle: 'Your learning profile',
      guestStatus: 'You are using SpeakUp as a guest. Create an account to sync your progress.',
      createAccount: 'Create an account',
      footerText: 'A little practice every day. ✨',
      voiceFooter: 'Speak naturally. Your AI teacher is listening.',
      optionalAccount: 'OPTIONAL ACCOUNT',
      saveProgress: 'Save your progress',
      accountIntro: 'You can keep learning as a guest, or sign in to sync your learning progress.',
      email: 'Email',
      password: 'Password',
      signIn: 'Sign in',
      signUp: 'Create account',
      continueGoogle: 'Continue with Google',
      continueGuest: 'Continue as guest',
      signOut: 'Sign out',
      signedIn: 'Signed in. Your progress is syncing.',
      guestMode: 'Guest mode. Your progress is saved on this device.',
      authError: 'Please check your email and password and try again.',
      needEmail: 'Enter a valid email address and a password of at least 6 characters.',
      googleError: 'Google sign-in could not start. Please try again.'
    },

    ar: {
      tagline: 'مدرّبك الشخصي لتعلّم الإنجليزية',
      online: 'متصل',
      account: 'الحساب',
      navHome: 'الرئيسية',
      navTeacher: 'المعلم الذكي',
      navChallenge: 'تحدي اليوم',
      navProgress: 'تقدمي',
      navProfile: 'الملف الشخصي',
      eyebrow: 'تعلّم بالسرعة التي تناسبك',
      heroTitle: 'تحدّث الإنجليزية بثقة.',
      heroText: 'تدرّب قليلاً كل يوم مع معلمك الشخصي للغة الإنجليزية بالذكاء الاصطناعي.',
      startLearning: 'ابدأ التعلّم',
      yourLevel: 'مستواك',
      chooseLevel: 'اختر مستواك',
      englishLevel: 'مستوى الإنجليزية',
      levelHelp: 'سيكيّف المعلم المفردات والقواعد والمحادثات وفق مستواك.',
      takeTest: 'أجرِ اختبار تحديد المستوى ←',
      quickPractice: 'تدريب سريع',
      readyToPractice: 'هل أنت مستعد للتدريب؟',
      quickText: 'اكتب رسالة أو تحدث أو أمْلِ رسالتك صوتياً. معلمك جاهز متى احتجته.',
      textChat: 'محادثة كتابية',
      voiceChat: 'محادثة صوتية',
      dailyPractice: 'تدريب يومي',
      dailyChallenge: 'تحدي الإنجليزية اليومي',
      challengeIntro: 'مهمة صغيرة كل يوم تصنع فرقاً حقيقياً.',
      todaysTask: 'مهمة اليوم',
      answerPlaceholder: 'اكتب إجابتك باللغة الإنجليزية...',
      submitAnswer: 'إرسال إجابتي',
      challengeStatus: 'اكتب إجابتك لإكمال تحدي اليوم.',
      practiceTogether: 'لنتدرّب معاً',
      aiTeacher: 'معلم الإنجليزية الذكي',
      teacherSub: 'اطرح الأسئلة وتعلّم المفردات وحسّن قواعدك.',
      messagePlaceholder: 'اكتب رسالة إلى معلمك الذكي...',
      stopListening: 'إيقاف الاستماع',
      teacherReady: 'معلمك الذكي جاهز.',
      yourJourney: 'رحلتك التعليمية',
      learningProgress: 'تقدمي في التعلّم',
      progressSub: 'كل جلسة تدريب تقرّبك من هدفك.',
      wordsLearned: 'كلمات تعلّمتها',
      grammarCorrections: 'تصحيحات نحوية',
      messagesSent: 'رسائل أرسلتها',
      learningDays: 'أيام التعلّم',
      yourAccount: 'حسابك',
      profileTitle: 'ملفك التعليمي',
      guestStatus: 'تستخدم SpeakUp كزائر. أنشئ حساباً لمزامنة تقدمك.',
      createAccount: 'إنشاء حساب',
      footerText: 'قليل من التدريب كل يوم. ✨',
      voiceFooter: 'تحدث بطبيعية، معلمك يستمع إليك.',
      optionalAccount: 'حساب اختياري',
      saveProgress: 'احفظ تقدمك',
      accountIntro: 'يمكنك مواصلة التعلّم كزائر أو تسجيل الدخول لمزامنة تقدمك.',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      signIn: 'تسجيل الدخول',
      signUp: 'إنشاء حساب',
      continueGoogle: 'المتابعة باستخدام Google',
      continueGuest: 'المتابعة كزائر',
      signOut: 'تسجيل الخروج',
      signedIn: 'تم تسجيل الدخول. تتم مزامنة تقدمك.',
      guestMode: 'وضع الزائر. تقدمك محفوظ على هذا الجهاز.',
      authError: 'تحقق من البريد الإلكتروني وكلمة المرور ثم حاول مجدداً.',
      needEmail: 'أدخل بريداً إلكترونياً صحيحاً وكلمة مرور من 6 أحرف على الأقل.',
      googleError: 'تعذر بدء تسجيل الدخول عبر Google. حاول مجدداً.'
    }
  };

  let language = localStorage.getItem('speakUpLanguage') || 'en';

  function applyLanguage(lang) {
    language = lang === 'ar' ? 'ar' : 'en';

    localStorage.setItem('speakUpLanguage', language);

    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.body.classList.toggle('rtl', language === 'ar');

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.dataset.i18n;
      if (translations[language][key]) {
        el.textContent = translations[language][key];
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.dataset.i18nPlaceholder;
      if (translations[language][key]) {
        el.placeholder = translations[language][key];
      }
    });

    const toggle = $('language-toggle');

    if (toggle) {
      toggle.textContent = language === 'ar' ? 'English' : 'العربية';
    }
  }

  applyLanguage(language);

  $('language-toggle')?.addEventListener('click', () => {
    applyLanguage(language === 'ar' ? 'en' : 'ar');
  });

  const modal = $('account-modal');
  const status = $('auth-status');

  const openModal = () => {
    if (modal) modal.hidden = false;
  };

  const closeModal = () => {
    if (modal) modal.hidden = true;
  };

  $('account-open')?.addEventListener('click', openModal);
  $('profile-account-open')?.addEventListener('click', openModal);
  $('account-close')?.addEventListener('click', closeModal);
  $('guest-continue')?.addEventListener('click', closeModal);

  modal?.addEventListener('click', e => {
    if (e.target === modal) closeModal();
  });

  $('quick-voice')?.addEventListener('click', () => {
    $('mic-btn')?.click();
  });

  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      document.querySelectorAll('.nav-link').forEach(x => {
        x.classList.remove('active');
      });

      link.classList.add('active');
    });
  });

  // Firebase configuration
  const firebaseConfig = {
    apiKey: 'AIzaSyDGAnU6wxvdO2GFP6cSpsLznATO6ZXZR_Q',
    authDomain: 'speakup-ai-18f62.firebaseapp.com',
    projectId: 'speakup-ai-18f62',
    storageBucket: 'speakup-ai-18f62.firebasestorage.app',
    messagingSenderId: '361379371799',
    appId: '1:361379371799:web:e831e1c5fd7fb82694b552'
  };

  if (!window.firebase) {
    console.warn('Firebase SDK unavailable; guest mode remains available.');
    return;
  }

  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }

    const auth = firebase.auth();
    const db = firebase.firestore();

    const progressKey = 'speakUpLearningProgress';
    const levelKey = 'speakUpSelectedLevel';
    const challengeKey = 'speakUpDailyChallengeCompletion';

    let activeUid = null;
    let syncTimer = null;

    const safeJSON = (key, fallback) => {
      try {
        return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback;
      } catch (_) {
        return fallback;
      }
    };

    const getGuestData = () => ({
      progress: safeJSON(progressKey, {}),
      level: localStorage.getItem(levelKey) || 'intermediate',
      challenge: safeJSON(challengeKey, null)
    });

    // Merge progress without losing XP, streaks, badges or XP history.
    const mergeProgress = (a = {}, b = {}) => {
      const merged = { ...a, ...b };

      [
        'wordsLearned',
        'corrections',
        'conversations',
        'xp',
        'currentStreak',
        'bestStreak'
      ].forEach(key => {
        merged[key] = Math.max(
          Number(a[key]) || 0,
          Number(b[key]) || 0
        );
      });

      // Combine learning days.
      merged.learningDays = [
        ...new Set([
          ...(Array.isArray(a.learningDays) ? a.learningDays : []),
          ...(Array.isArray(b.learningDays) ? b.learningDays : [])
        ])
      ].sort();

      // Combine learned vocabulary without duplicates.
      const words = new Map();

      [
        ...(Array.isArray(a.learnedVocabulary) ? a.learnedVocabulary : []),
        ...(Array.isArray(b.learnedVocabulary) ? b.learnedVocabulary : [])
      ].forEach(word => {
        const normalized = String(word).toLowerCase();
        words.set(normalized, word);
      });

      merged.learnedVocabulary = [...words.values()];

      // Keep the most recent conversations.
      const recent = [
        ...(Array.isArray(a.recentConversations) ? a.recentConversations : []),
        ...(Array.isArray(b.recentConversations) ? b.recentConversations : [])
      ];

      merged.recentConversations = recent.slice(-10);

      // Combine earned badges.
      merged.badges = [
        ...new Set([
          ...(Array.isArray(a.badges) ? a.badges : []),
          ...(Array.isArray(b.badges) ? b.badges : [])
        ])
      ];

      // Combine XP event IDs to prevent duplicate rewards.
      merged.xpEvents = [
        ...new Set([
          ...(Array.isArray(a.xpEvents) ? a.xpEvents : []),
          ...(Array.isArray(b.xpEvents) ? b.xpEvents : [])
        ].map(String))
      ].slice(-300);

      // Preserve the most recent XP reason when available.
      merged.lastXPReason =
        b.lastXPReason ||
        a.lastXPReason ||
        '';

      return merged;
    };

    const updateAccountUI = user => {
      const label = $('account-status');
      const accountButton = $('account-open');

      if (user) {
        if (label) {
          label.textContent =
            (language === 'ar' ? 'تم تسجيل الدخول باسم ' : 'Signed in as ') +
            (user.email || user.displayName || 'Google user');
        }

        $('profile-account-open')?.setAttribute('hidden', '');
        $('sign-out')?.removeAttribute('hidden');

        if (accountButton) {
          accountButton.textContent =
            language === 'ar' ? 'حسابي' : 'My account';
        }

        $('auth-form')?.setAttribute('hidden', '');

      } else {
        if (label) {
          label.textContent = translations[language].guestStatus;
        }

        $('profile-account-open')?.removeAttribute('hidden');
        $('sign-out')?.setAttribute('hidden', '');

        if (accountButton) {
          accountButton.textContent = translations[language].account;
        }

        $('auth-form')?.removeAttribute('hidden');
      }
    };

    const setStatus = message => {
      if (status) status.textContent = message;
    };

    async function syncToCloud() {
      if (!activeUid) return;

      const payload = {
        ...getGuestData(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      await db.collection('users')
        .doc(activeUid)
        .set(payload, { merge: true });
    }

    async function onLogin(user) {
      activeUid = user.uid;

      try {
        const ref = db.collection('users').doc(user.uid);
        const snap = await ref.get();
        const guest = getGuestData();

        if (snap.exists) {
          const cloud = snap.data() || {};

          const merged = mergeProgress(
            cloud.progress || {},
            guest.progress || {}
          );

          localStorage.setItem(
            progressKey,
            JSON.stringify(merged)
          );

          if (cloud.level) {
            localStorage.setItem(levelKey, cloud.level);
          } else {
            localStorage.setItem(levelKey, guest.level);
          }

          if (cloud.challenge) {
            localStorage.setItem(
              challengeKey,
              JSON.stringify(cloud.challenge)
            );
          } else if (guest.challenge) {
            localStorage.setItem(
              challengeKey,
              JSON.stringify(guest.challenge)
            );
          }

          await ref.set({
            progress: merged,
            level: localStorage.getItem(levelKey),
            challenge: safeJSON(challengeKey, null),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });

        } else {
          await ref.set({
            ...guest,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          });
        }

        updateAccountUI(user);
        setStatus(translations[language].signedIn);
        closeModal();

      } catch (error) {
        console.error('Progress sync failed:', error);

        setStatus(
          'Signed in, but cloud sync failed. Check Firestore rules and connection.'
        );

        updateAccountUI(user);
      }
    }

    auth.onAuthStateChanged(user => {
      if (user) {
        onLogin(user);
      } else {
        activeUid = null;
        updateAccountUI(null);
      }
    });

    const validate = () => {
      const email = $('auth-email')?.value.trim() || '';
      const password = $('auth-password')?.value || '';

      if (!email || password.length < 6) {
        setStatus(translations[language].needEmail);
        return null;
      }

      return { email, password };
    };

    $('email-signup')?.addEventListener('click', async () => {
      const data = validate();
      if (!data) return;

      try {
        setStatus('Creating account...');

        await auth.createUserWithEmailAndPassword(
          data.email,
          data.password
        );

      } catch (e) {
        setStatus(e.message || translations[language].authError);
      }
    });

    $('email-signin')?.addEventListener('click', async () => {
      const data = validate();
      if (!data) return;

      try {
        setStatus('Signing in...');

        await auth.signInWithEmailAndPassword(
          data.email,
          data.password
        );

      } catch (e) {
        setStatus(e.message || translations[language].authError);
      }
    });

    $('google-signin')?.addEventListener('click', async () => {
      try {
        const provider = new firebase.auth.GoogleAuthProvider();

        setStatus('Opening Google sign-in...');

        await auth.signInWithPopup(provider);

      } catch (e) {
        if (
          e.code === 'auth/popup-blocked' ||
          e.code === 'auth/popup-closed-by-user'
        ) {
          try {
            await auth.signInWithRedirect(
              new firebase.auth.GoogleAuthProvider()
            );
          } catch (err) {
            setStatus(err.message || translations[language].googleError);
          }
        } else {
          setStatus(e.message || translations[language].googleError);
        }
      }
    });

    auth.getRedirectResult().catch(e => {
      setStatus(e.message || translations[language].googleError);
    });

    $('sign-out')?.addEventListener('click', async () => {
      try {
        await auth.signOut();
        closeModal();
        setStatus(translations[language].guestMode);

      } catch (e) {
        setStatus(e.message);
      }
    });

    // Automatically sync local progress changes to Firebase.
    const originalSetItem = Storage.prototype.setItem;

    Storage.prototype.setItem = function(key, value) {
      originalSetItem.call(this, key, value);

      if (
        key === progressKey ||
        key === levelKey ||
        key === challengeKey
      ) {
        if (activeUid) {
          clearTimeout(syncTimer);

          syncTimer = setTimeout(() => {
            syncToCloud().catch(error => {
              console.warn('Cloud save failed:', error);
            });
          }, 900);
        }
      }
    };

  } catch (error) {
    console.error('Firebase initialization failed:', error);

    if (status) {
      status.textContent =
        'Account features are unavailable right now. Guest learning still works.';
    }
  }
})();
