/* ==========================================================================
   ADK Field Guide — application shell, routing, lessons, progress, pages
   ========================================================================== */
(function () {
  "use strict";

  const META = window.ADK_META;
  const WEEKS = window.ADK_WEEKS || [];
  const LESSONS = WEEKS.flatMap((week) =>
    week.days.map((day) => Object.assign({}, day, { week: week.n }))
  );
  const LESSON_BY_ID = new Map(LESSONS.map((lesson) => [lesson.id, lesson]));
  const LESSON_INDEX = new Map(LESSONS.map((lesson, index) => [lesson.id, index]));
  const WEEK_BY_N = new Map(WEEKS.map((week) => [week.n, week]));
  const STORAGE_KEY = "adk-field-guide-v1";

  const ICONS = {
    check: '<path d="m5 12 4.2 4.2L19 6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    arrow: '<path d="M5 12h13m-5-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    clock: '<circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.6V12l3 1.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    close: '<path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    copy: '<rect x="8" y="8" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 15V6.5A1.5 1.5 0 0 1 7.5 5H15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    list: '<path d="M8 7h11M8 12h11M8 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    reset: '<path d="M4 11a8 8 0 1 1 2.3 6.1M4 5v6h6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    download: '<path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    external: '<path d="M9 5h10v10M19 5 5 19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="m8 5 11 7-11 7V5Z" fill="currentColor"/>',
    restart: '<path d="M5 11a7 7 0 1 1 2.1 6M5 6v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  };

  function icon(name, size) {
    const s = size || 16;
    return `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function rich(text) {
    return esc(text).replace(/`([^`]+)`/g, "<code>$1</code>");
  }

  /* ----------------------------------------------------------------------
     State
     ---------------------------------------------------------------------- */
  function defaultState() {
    return {
      completed: {},
      quiz: {},
      checks: {},
      notes: {},
      capstone: {},
      lastLesson: null,
      startedAt: new Date().toISOString()
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const base = defaultState();
      return {
        completed: parsed.completed && typeof parsed.completed === "object" ? parsed.completed : base.completed,
        quiz: parsed.quiz && typeof parsed.quiz === "object" ? parsed.quiz : base.quiz,
        checks: parsed.checks && typeof parsed.checks === "object" ? parsed.checks : base.checks,
        notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : base.notes,
        capstone: parsed.capstone && typeof parsed.capstone === "object" ? parsed.capstone : base.capstone,
        lastLesson: parsed.lastLesson || null,
        startedAt: parsed.startedAt || base.startedAt
      };
    } catch (error) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      toast("Could not save progress in this browser.");
    }
  }

  function completedCount() {
    return LESSONS.reduce((sum, lesson) => sum + (state.completed[lesson.id] ? 1 : 0), 0);
  }

  function quizCorrectCount() {
    let total = 0;
    for (const lesson of LESSONS) {
      const answers = state.quiz[lesson.id] || [];
      lesson.quiz.forEach((item, index) => {
        if (answers[index] === item.answer) total += 1;
      });
    }
    return total;
  }

  function quizAskedCount() {
    let total = 0;
    for (const lesson of LESSONS) {
      const answers = state.quiz[lesson.id] || [];
      lesson.quiz.forEach((item, index) => {
        if (Number.isInteger(answers[index])) total += 1;
      });
    }
    return total;
  }

  function getWeekMeta(n) {
    return META.weeks.find((week) => week.n === n) || { title: "Week " + n, theme: "", color: "moss" };
  }

  function getContinueLesson() {
    return LESSONS.find((lesson) => !state.completed[lesson.id]) || LESSONS[LESSONS.length - 1];
  }

  function weekDone(n) {
    const week = WEEK_BY_N.get(n);
    if (!week) return 0;
    return week.days.filter((day) => state.completed[day.id]).length;
  }

  /* ----------------------------------------------------------------------
     Live agent chat widget
     ---------------------------------------------------------------------- */
  const CHAT_GREETING = "Hi! I'm the Northstar refund desk. Tell me your order ID, what went wrong, and how much you paid. I can auto-approve up to $150, pause for human approval above that, or explain a denial.";
  let chatState = newChatState();
  let chatController = null;

  function newChatState() {
    return {
      sessionId: null,
      messages: [{ role: "assistant", text: CHAT_GREETING }],
      pendingInterrupt: null,
      busy: false
    };
  }

  function chatEndpoint() {
    if (META.liveAgent && META.liveAgent.enabled === false) return "";
    return window.ADK_CHAT_ENDPOINT || (META.liveAgent && META.liveAgent.endpoint) || "";
  }

  function chatRoleLabel(role) {
    if (role === "user") return "You";
    if (role === "error") return "Connection";
    return "Northstar";
  }

  function renderChatMessages() {
    return chatState.messages.map(function (message) {
      return '<div class="chat-msg chat-msg--' + esc(message.role) + '">' +
        '<span class="chat-who">' + esc(chatRoleLabel(message.role)) + "</span>" +
        "<p>" + esc(message.text) + "</p></div>";
    }).join("");
  }

  function renderLiveAgentSection() {
    const cfg = META.liveAgent || {};
    const available = !!chatEndpoint();
    const prompts = [
      { label: "Auto refund · order 1042", prompt: "Order 1042 arrived damaged; I paid $89." },
      { label: "Human approval · order 1088", prompt: "Order 1088 arrived damaged; I paid $420." },
      { label: "Flagged order · order 1099", prompt: "Order 1099 arrived damaged; I paid $210." },
      { label: "Missing order ID", prompt: "I need help with a refund." }
    ];
    const promptButtons = prompts.map(function (item) {
      return '<button class="chat-chip" type="button" data-action="chat-prompt" data-prompt="' + esc(item.prompt) + '">' + esc(item.label) + "</button>";
    }).join("");
    const title = available ? "Test the deployed Northstar agent." : "Live Northstar preview is paused.";
    const lede = available
      ? "The Week 3 refund graph is running on Vertex AI Agent Runtime. Ask for a refund and watch deterministic checks, a code router, and one final model reply work together."
      : "Live Vertex AI calls are disabled right now. The reference agent and its Agent Runtime deployment remain available; inspect the console or run the reference locally.";
    const note = available
      ? "Public demo proxy · replies may take a few seconds · may be rate-limited (10 messages/min per IP) · don’t send personal data"
      : "Live demo paused · no Vertex AI calls are being made";

    return '<section class="live-agent-section" id="live-agent" aria-labelledby="live-agent-title">' +
      '<div class="live-agent-copy">' +
        '<p class="eyebrow">Live agent · Agent Runtime</p>' +
        '<h2 id="live-agent-title">' + esc(title) + "</h2>" +
        '<p class="live-agent-lede">' + esc(lede) + "</p>" +
        '<ul class="live-agent-points">' +
          '<li><strong>Order 1042 · $89</strong><span>Auto-approved under the $150 threshold. Look for refund ID RF-1042.</span></li>' +
          '<li><strong>Order 1088 · $420</strong><span>Pauses for human approval. Approve or reject with the buttons, or type yes or no.</span></li>' +
          '<li><strong>Order 1099 · $210</strong><span>Flagged order. Code denies it before any model writes a reply.</span></li>' +
          '<li><strong>No order ID</strong><span>The graph asks for the missing details instead of guessing.</span></li>' +
        "</ul>" +
        '<div class="live-agent-links">' +
          '<a class="btn btn-small" href="' + esc(cfg.consoleUrl || "#/capstone") + '" target="_blank" rel="noopener noreferrer">Open Agent Runtime console ' + icon("external", 13) + "</a>" +
          '<span class="live-agent-note">' + esc(note) + "</span>" +
        "</div>" +
      "</div>" +
      '<div class="chat-card" data-chat-card>' +
        '<div class="chat-head">' +
          '<div class="chat-ident"><span class="chat-dot" aria-hidden="true"></span><strong>northstar</strong><span>Agent Runtime · ' + esc(cfg.region || "us-central1") + "</span></div>" +
          '<span class="chat-model">' + esc(cfg.model || "gemini") + "</span>" +
        "</div>" +
        '<div class="chat-log" data-chat-log role="log" aria-live="polite" aria-label="Conversation with Northstar"></div>' +
        '<div class="chat-approval" data-chat-approval hidden></div>' +
        '<div class="chat-quick" data-chat-quick aria-label="Example prompts">' + (available ? promptButtons : "") + "</div>" +
        '<div class="chat-compose">' +
          '<input class="chat-input" id="chat-input" type="text" data-chat-input maxlength="600" autocomplete="off" placeholder="Ask about an order..." aria-label="Message Northstar"' + (available ? "" : " disabled") + ">" +
          '<button class="btn btn-primary btn-small" type="button" data-action="chat-send"' + (available ? "" : " disabled") + ">Send</button>" +
        "</div>" +
        '<div class="chat-foot"><span data-chat-status role="status">Ready</span><button class="chat-reset" type="button" data-action="chat-reset">Reset chat</button></div>' +
        (available ? "" : '<p class="chat-offline">The live preview is paused; no Vertex AI calls are being made. Open the Agent Runtime console or run the reference locally.</p>') +
      "</div>" +
    "</section>";
  }

  function updateChatUI() {
    const card = document.querySelector("[data-chat-card]");
    if (!card) return;
    const log = card.querySelector("[data-chat-log]");
    if (log) {
      log.innerHTML = renderChatMessages();
      log.scrollTop = log.scrollHeight;
    }
    const available = !!chatEndpoint();
    const approvals = card.querySelector("[data-chat-approval]");
    if (approvals) {
      if (chatState.pendingInterrupt && !chatState.busy) {
        approvals.hidden = false;
        approvals.innerHTML = '<span class="chat-approval-label">Human decision required</span>' +
          '<button class="btn btn-small btn-primary" type="button" data-action="chat-approval" data-value="yes">Approve refund</button>' +
          '<button class="btn btn-small" type="button" data-action="chat-approval" data-value="no">Reject</button>';
      } else {
        approvals.hidden = true;
        approvals.innerHTML = "";
      }
    }
    const quick = card.querySelector("[data-chat-quick]");
    if (quick) quick.hidden = chatState.busy || !!chatState.pendingInterrupt;
    const input = card.querySelector("[data-chat-input]");
    if (input) {
      input.disabled = !available || chatState.busy;
      input.placeholder = chatState.pendingInterrupt ? "Reply yes or no..." : "Ask about an order...";
    }
    const send = card.querySelector('[data-action="chat-send"]');
    if (send) send.disabled = !available || chatState.busy;
    const status = card.querySelector("[data-chat-status]");
    if (status) {
      status.textContent = !available
        ? "Live preview paused"
        : chatState.busy
          ? "Northstar is thinking…"
          : chatState.pendingInterrupt
            ? "Waiting for your approval"
            : "Ready";
    }
    card.classList.toggle("is-busy", chatState.busy);
  }

  function scrollToLiveAgent() {
    const section = document.getElementById("live-agent");
    if (!section) return;
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    const input = section.querySelector("[data-chat-input]");
    if (input && !input.disabled) window.setTimeout(function () { input.focus({ preventScroll: true }); }, 450);
  }

  async function requestChat(payload) {
    const endpoint = chatEndpoint();
    if (!endpoint || chatState.busy) return false;
    if (chatController) chatController.abort();
    const controller = new AbortController();
    chatController = controller;
    chatState.busy = true;
    updateChatUI();
    let success = false;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      let data = {};
      try { data = await response.json(); } catch (error) { data = {}; }
      if (!response.ok) throw new Error(data.error || "The live agent is unavailable right now.");
      if (data.sessionId) chatState.sessionId = data.sessionId;
      if (data.interrupt) {
        chatState.pendingInterrupt = { id: data.interrupt.id, message: data.interrupt.message || "The agent is waiting for approval." };
        chatState.messages.push({ role: "assistant", text: chatState.pendingInterrupt.message });
      } else {
        chatState.pendingInterrupt = null;
        chatState.messages.push({ role: "assistant", text: data.reply || "The agent returned an empty reply." });
      }
      success = true;
    } catch (error) {
      if (error && error.name === "AbortError") return false;
      chatState.messages.push({ role: "error", text: (error && error.message) || "The live agent is unavailable right now." });
    } finally {
      if (chatController === controller) {
        chatState.busy = false;
        chatController = null;
        updateChatUI();
      }
    }
    return success;
  }

  async function sendChatMessage(text) {
    const trimmed = String(text == null ? "" : text).trim();
    if (!chatEndpoint() || chatState.busy || !trimmed) return;
    if (chatState.pendingInterrupt) {
      const answer = trimmed.toLowerCase();
      if (answer === "yes" || answer === "no") {
        await resumeChatDecision(answer);
        return;
      }
      chatState.messages.push({ role: "assistant", text: "Please approve or reject the pending refund first. Use the buttons or type yes or no." });
      updateChatUI();
      return;
    }
    chatState.messages.push({ role: "user", text: trimmed });
    await requestChat({ message: trimmed, sessionId: chatState.sessionId });
  }

  async function resumeChatDecision(value) {
    if (!chatState.pendingInterrupt || chatState.busy) return;
    const pending = chatState.pendingInterrupt;
    chatState.messages.push({ role: "user", text: value === "yes" ? "Yes, approve the refund." : "No, reject the refund." });
    chatState.pendingInterrupt = null;
    const ok = await requestChat({
      sessionId: chatState.sessionId,
      resume: { interruptId: pending.id, value: value }
    });
    if (!ok && !chatState.pendingInterrupt) {
      chatState.pendingInterrupt = pending;
      updateChatUI();
    }
  }

  function sendChatFromInput() {
    const input = document.querySelector("[data-chat-input]");
    if (!input || input.disabled) return;
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    sendChatMessage(text);
  }

  function resetChat() {
    if (chatController) {
      chatController.abort();
      chatController = null;
    }
    chatState = newChatState();
    updateChatUI();
  }

  /* ----------------------------------------------------------------------
     Highlighting
     ---------------------------------------------------------------------- */
  const KEYWORDS = [
    "from", "import", "def", "class", "return", "if", "elif", "else", "for", "while", "in", "not", "and",
    "or", "is", "None", "True", "False", "async", "await", "try", "except", "finally", "raise", "with",
    "as", "lambda", "yield", "pass", "break", "continue", "literal", "match", "case", "const", "let",
    "function", "export", "default", "new", "typeof", "interface", "type", "extends", "implements", "public",
    "private", "void", "null", "true", "false", "export", "adk", "uv", "pip", "npx", "agents-cli", "pytest",
    "echo", "source", "curl", "gcloud", "mkdir", "cd"
  ];
  function highlight(code, lang) {
    const escaped = esc(code);
    if (lang === "text" || lang === "markdown") return escaped;
    const pattern = new RegExp(
      '("""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\')' +
      "|(#[^\\n]*)" +
      "|(@[A-Za-z_][\\w.]*)" +
      "|\\b(" + KEYWORDS.join("|") + ")\\b" +
      "|\\b(\\d+(?:\\.\\d+)?)\\b",
      "gm"
    );
    return escaped.replace(pattern, function (match, str, comment, dec, keyword, num) {
      if (str) return '<span class="tok-s">' + str + "</span>";
      if (comment) return '<span class="tok-c">' + comment + "</span>";
      if (dec) return '<span class="tok-d">' + dec + "</span>";
      if (keyword) return '<span class="tok-k">' + keyword + "</span>";
      if (num) return '<span class="tok-n">' + num + "</span>";
      return match;
    });
  }

  /* ----------------------------------------------------------------------
     Toast + chrome
     ---------------------------------------------------------------------- */
  let toastTimer = null;
  function toast(message) {
    const region = document.getElementById("toast-region");
    if (!region) return;
    region.innerHTML = '<div class="toast">' + esc(message) + "</div>";
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { region.innerHTML = ""; }, 2800);
  }

  function updateChrome() {
    const done = completedCount();
    const total = LESSONS.length;
    const pct = total ? done / total : 0;
    const ring = document.getElementById("progress-ring");
    if (ring) ring.style.setProperty("--p", (pct * 360).toFixed(1) + "deg");
    const count = document.getElementById("progress-count");
    if (count) count.textContent = done + "/" + total;
    const pill = document.getElementById("progress-pill");
    if (pill) pill.setAttribute("aria-label", "Course progress: " + done + " of " + total + " lessons complete");

    document.querySelectorAll("[data-sidebar-fill]").forEach(function (el) {
      el.style.width = (pct * 100).toFixed(1) + "%";
    });
    document.querySelectorAll("[data-sidebar-count]").forEach(function (el) {
      el.textContent = done + " of " + total + " lessons complete";
    });
    document.querySelectorAll(".side-lesson").forEach(function (el) {
      el.classList.toggle("is-done", !!state.completed[el.dataset.lesson]);
    });
    document.querySelectorAll(".week-days a").forEach(function (el) {
      el.classList.toggle("is-done", !!state.completed[el.dataset.lesson]);
    });
    document.querySelectorAll("[data-lab-progress]").forEach(updateLabProgress);
    document.querySelectorAll("[data-week-progress]").forEach(updateWeekProgress);
  }

  function updateLabProgress(el) {
    const lessonId = el.dataset.labProgress;
    const lesson = LESSON_BY_ID.get(lessonId);
    if (!lesson) return;
    const checks = state.checks[lessonId] || [];
    const done = lesson.lab.steps.reduce((sum, _, index) => sum + (checks[index] ? 1 : 0), 0);
    el.textContent = done + "/" + lesson.lab.steps.length + " steps";
  }

  function updateWeekProgress(el) {
    const n = Number(el.dataset.weekProgress);
    el.textContent = weekDone(n) + "/5 done";
  }

  /* ----------------------------------------------------------------------
     Navigation
     ---------------------------------------------------------------------- */
  function parseHash() {
    const raw = window.location.hash.replace(/^#\/?/, "");
    const parts = raw.split("/").filter(Boolean);
    if (!parts.length) return { name: "home" };
    if (parts[0] === "lesson") return { name: "lesson", id: parts[1] || "w1d1" };
    if (parts[0] === "labs") return { name: "labs", id: parts[1] || "event-loop" };
    if (parts[0] === "capstone") return { name: "capstone" };
    if (parts[0] === "research") return { name: "research" };
    return { name: "notfound" };
  }

  function setActiveNav(name) {
    document.querySelectorAll("[data-nav]").forEach(function (link) {
      link.classList.toggle("is-active", link.dataset.nav === name);
    });
  }

  function closeMenu() {
    const nav = document.getElementById("topnav");
    const btn = document.getElementById("menu-toggle");
    if (nav) nav.classList.remove("is-open");
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "Open navigation");
    }
  }

  function closeSidebar() {
    const sidebar = document.querySelector(".course-sidebar");
    const scrim = document.querySelector(".sidebar-scrim");
    if (sidebar) sidebar.classList.remove("is-open");
    if (scrim) scrim.classList.remove("is-open");
  }

  /* ----------------------------------------------------------------------
     Home
     ---------------------------------------------------------------------- */
  function renderHome() {
    const next = getContinueLesson();
    const started = completedCount() > 0;
    const ctaLabel = started ? "Continue · Day " + next.day : META.hero.primaryCta;
    const ctaHref = "#/lesson/" + next.id;

    const stats = META.stats.map(function (stat) {
      return '<div class="stat"><strong>' + esc(stat.value) + "</strong><span>" + esc(stat.label) + "</span></div>";
    }).join("");

    const weekCards = WEEKS.map(function (week) {
      const meta = getWeekMeta(week.n);
      const themeClass = "theme-" + (meta.color || "moss");
      const days = week.days.map(function (day) {
        const done = !!state.completed[day.id];
        return '<li><a href="#/lesson/' + day.id + '" data-lesson="' + day.id + '" class="' + (done ? "is-done" : "") + '">' +
          '<span class="d-num">D' + String(day.day).padStart(2, "0") + "</span>" +
          '<span class="d-title">' + esc(day.title) + "</span>" +
          '<span class="d-check" aria-label="Complete">' + icon("check", 13) + "</span></a></li>";
      }).join("");
      return '<article class="week-card ' + themeClass + '">' +
        '<div class="week-card-top"><div><div class="week-label">' + esc(meta.eyebrow) + "</div>" +
        "<h3>" + esc(meta.title) + '</h3><p class="week-theme">' + esc(meta.theme) + "</p></div>" +
        '<div class="week-num" aria-hidden="true">0' + week.n + "</div></div>" +
        '<p class="week-promise">' + esc(meta.promise) + "</p>" +
        '<ul class="week-days">' + days + "</ul>" +
        '<div class="week-card-foot"><div class="week-project">BUILD THIS WEEK<strong>' + esc(meta.project) + "</strong></div>" +
        '<a class="week-go" href="#/lesson/' + week.days[0].id + '">Open week ' + icon("arrow", 13) + "</a></div></article>";
    }).join("");

    const howCards = META.howToUse.map(function (item, index) {
      return '<div class="how-card"><span class="how-num">0' + (index + 1) + '</span><h3>' + esc(item.title) + "</h3><p>" + esc(item.body) + "</p></div>";
    }).join("");

    const labs = window.ADK_LABS ? window.ADK_LABS.list() : [];
    const teaserIds = ["event-loop", "router", "eval"];
    const labTeasers = teaserIds.map(function (id) {
      const lab = labs.find(function (item) { return item.id === id; });
      if (!lab) return "";
      return '<a class="lab-teaser" href="#/labs/' + lab.id + '"><div class="lab-kicker"><span class="pill pill--moss">' + esc(lab.week) + '</span><span class="pill">Interactive</span></div>' +
        "<h3>" + esc(lab.name) + "</h3><p>" + esc(lab.blurb) + '</p><span class="lab-open">Open lab ' + icon("arrow", 13) + "</span></a>";
    }).join("");

    return '<div class="page home-page fade-in">' +
      '<section class="home-hero">' +
        '<div class="hero-copy">' +
          '<p class="eyebrow">' + esc(META.hero.eyebrow) + "</p>" +
          '<h1>Build agents that <span class="hl">survive</span> contact with production.</h1>' +
          '<p class="hero-lede">' + esc(META.hero.lede) + "</p>" +
          '<div class="hero-actions"><a class="btn btn-primary" href="' + ctaHref + '">' + esc(ctaLabel) + " " + icon("arrow", 16) + '</a>' +
          '<a class="btn" href="#/labs">Open the labs</a>' +
          '<button class="btn" type="button" data-action="scroll-live">' + (chatEndpoint() ? "Test live agent" : "Live agent paused") + '</button></div>' +
          '<ul class="hero-meta"><li>ADK Python ' + esc(META.adkVersion) + "</li><li>Research verified " + esc(META.verified) + "</li><li>No API key needed for browser labs</li></ul>" +
        "</div>" +
        heroTrace() +
      "</section>" +
      '<section class="stats-strip" aria-label="Course at a glance">' + stats + "</section>" +
      renderLiveAgentSection() +
      '<section aria-labelledby="route-title">' +
        '<div class="section-head"><div><p class="eyebrow">The route</p><h2 id="route-title">From one agent to a production system.</h2></div>' +
        "<p>Each week adds one layer and ends with a build. The same Northstar project grows with you — no disconnected toy examples.</p></div>" +
        '<div class="week-grid">' + weekCards + "</div>" +
      "</section>" +
      '<section aria-labelledby="method-title">' +
        '<div class="section-head"><div><p class="eyebrow">How this works</p><h2 id="method-title">Read less. Prove more.</h2></div>' +
        "<p>Every lesson ends with a lab, a quiz, and a field note. The interactive labs run entirely in your browser.</p></div>" +
        '<div class="how-grid">' + howCards + "</div>" +
      "</section>" +
      '<section aria-labelledby="labs-title">' +
        '<div class="section-head"><div><p class="eyebrow">Interactive labs</p><h2 id="labs-title">Break the system on purpose.</h2></div>' +
        '<a class="btn btn-small" href="#/labs">All six labs ' + icon("arrow", 14) + "</a></div>" +
        '<div class="lab-teaser-grid">' + labTeasers + "</div>" +
      "</section>" +
      '<section class="evidence-strip" aria-labelledby="evidence-title">' +
        '<div><p class="eyebrow" style="color: var(--lime)">Evidence-first</p><h2 id="evidence-title">Built from live docs, not memory.</h2>' +
        "<p>ADK 2.x moved quickly in 2026. This course was checked against official documentation, release metadata, the installed 2.17.1 package, and independent practitioner reviews. The research dossier shows the receipts — including where popular tutorials are already stale.</p>" +
        '<a class="btn" href="#/research">Read the research dossier ' + icon("arrow", 15) + "</a></div>" +
        '<dl class="evidence-facts">' +
          '<div><dt class="k">2.0 GA</dt><dd class="v">May 19, 2026 — graph Workflow Runtime replaces the hierarchical executor.</dd></div>' +
          '<div><dt class="k">Current</dt><dd class="v">google-adk 2.17.1 on PyPI; 1.40.0 still maintained for 1.x teams.</dd></div>' +
          '<div><dt class="k">Runtime</dt><dd class="v">Graph workflows, dynamic workflows, and collaborative teams share one engine.</dd></div>' +
          '<div><dt class="k">Reality</dt><dd class="v">Independent reviews praise the tooling and flag a real learning curve. This course sequences it.</dd></div>' +
        "</dl>" +
      "</section>" +
    "</div>";
  }

  function heroTrace() {
    const rows = [
      { cls: "is-llm", ico: "M", name: "triage_agent", sub: "model", time: "0.4s" },
      { cls: "is-fn", ico: "ƒ", name: "normalize", sub: "function", time: "0.0s" },
      { cls: "is-fn", ico: "ƒ", name: "check_order · check_policy · check_fraud", sub: "parallel", time: "0.04s" },
      { cls: "is-fn", ico: "J", name: "join_checks", sub: "JoinNode", time: "0.0s" },
      { cls: "is-fn", ico: "↯", name: "risk_router", sub: "route → APPROVAL", time: "0.0s" },
      { cls: "is-human is-paused", ico: "H", name: "request_approval", sub: "paused → human: yes", time: "12.8s" },
      { cls: "is-fn", ico: "ƒ", name: "auto_refund", sub: "tool", time: "0.2s" },
      { cls: "is-llm", ico: "M", name: "compose_reply", sub: "model", time: "0.9s" }
    ].map(function (row) {
      return '<div class="trace-row ' + row.cls + '"><span class="trace-ico">' + row.ico + '</span>' +
        '<span class="trace-name">' + esc(row.name) + "<small>" + esc(row.sub) + "</small></span>" +
        '<span class="trace-time">' + esc(row.time) + "</span></div>";
    }).join("");
    return '<aside class="hero-trace" aria-label="Example execution trace for a $420 refund approval">' +
      '<div class="trace-top"><span class="trace-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="trace-title">northstar_desk / trace</span><span class="trace-badge">5 / 5 eval</span></div>' +
      '<div class="trace-rows">' + rows + "</div>" +
      '<div class="trace-foot"><span><strong>1</strong> human pause</span><span><strong>2</strong> model calls</span><span><strong>2,180</strong> tokens</span><span><strong>1</strong> refund</span></div>' +
    "</aside>";
  }

  /* ----------------------------------------------------------------------
     Lesson page
     ---------------------------------------------------------------------- */
  function renderSidebar(activeId) {
    const groups = WEEKS.map(function (week) {
      const meta = getWeekMeta(week.n);
      const items = week.days.map(function (day) {
        const active = day.id === activeId;
        const done = !!state.completed[day.id];
        return '<a class="side-lesson ' + (active ? "is-active " : "") + (done ? "is-done" : "") + '" href="#/lesson/' + day.id + '" data-lesson="' + day.id + '"' + (active ? ' aria-current="page"' : "") + ">" +
          '<span class="side-dot">' + (done ? icon("check", 11) : String(day.day).padStart(2, "0")) + "</span>" +
          '<span class="side-title">' + esc(day.title) + "</span>" +
          '<span class="side-kicker">Day ' + day.day + " · " + esc(day.kicker) + "</span></a>";
      }).join("");
      return '<div class="sidebar-week"><p class="sidebar-week-title"><strong>Week ' + week.n + " · " + esc(meta.title) + "</strong><span>" + weekDone(week.n) + "/5</span></p>" + items + "</div>";
    }).join("");
    const done = completedCount();
    return '<aside class="course-sidebar" id="course-sidebar" aria-label="Course outline">' +
      '<div class="sidebar-head"><h2>Course outline</h2><button class="icon-btn sidebar-close" type="button" data-action="close-sidebar" aria-label="Close course outline">' + icon("close", 18) + "</button></div>" +
      '<div class="sidebar-progress"><div class="sidebar-progress-track"><span data-sidebar-fill style="width:' + ((done / LESSONS.length) * 100).toFixed(1) + '%"></span></div><p data-sidebar-count>' + done + " of " + LESSONS.length + " lessons complete</p></div>" +
      groups + "</aside>" +
      '<div class="sidebar-scrim" data-action="close-sidebar"></div>';
  }

  function renderSection(section) {
    const body = Array.isArray(section.body) ? section.body.map(function (p) { return "<p>" + p + "</p>"; }).join("") : "<p>" + (section.body || "") + "</p>";
    if (section.type === "text") {
      return '<section class="lesson-block">' + (section.title ? "<h2>" + section.title + "</h2>" : "") + body + "</section>";
    }
    if (section.type === "callout") {
      const labels = { key: "Key idea", tip: "Practitioner tip", warn: "Watch out", note: "Note", caution: "Caution" };
      return '<aside class="callout callout--' + section.tone + '"><div class="callout-label">' + (labels[section.tone] || "Note") + "</div>" +
        (section.title ? "<h3>" + section.title + "</h3>" : "") + body + "</aside>";
    }
    if (section.type === "code") {
      return '<figure class="code-card"><div class="code-head"><span class="code-lang">' + esc(section.language || "code") + "</span>" +
        '<span class="code-title">' + esc(section.title || "") + '</span><button class="copy-btn" type="button" data-action="copy-code" aria-label="Copy code">' + icon("copy", 12) + " Copy</button></div>" +
        '<pre><code class="language-' + esc(section.language || "text") + '">' + highlight(section.code, section.language) + "</code></pre>" +
        (section.caption ? "<figcaption>" + section.caption + "</figcaption>" : "") + "</figure>";
    }
    if (section.type === "table") {
      const head = section.headers.map(function (h) { return "<th>" + h + "</th>"; }).join("");
      const rows = section.rows.map(function (row) {
        return "<tr>" + row.map(function (cell) { return "<td>" + cell + "</td>"; }).join("") + "</tr>";
      }).join("");
      return '<div class="table-wrap"><table>' + (section.title ? "<caption>" + esc(section.title) + "</caption>" : "") +
        "<thead><tr>" + head + "</tr></thead><tbody>" + rows + "</tbody></table></div>";
    }
    if (section.type === "list") {
      const tag = section.ordered ? "ol" : "ul";
      const items = section.items.map(function (item) { return "<li>" + item + "</li>"; }).join("");
      return '<div class="list-block">' + (section.title ? "<h3>" + section.title + "</h3>" : "") + "<" + tag + ">" + items + "</" + tag + "></div>";
    }
    if (section.type === "labs") {
      return '<aside class="lab-launch"><div><h3>' + esc(section.title || "Interactive lab") + "</h3><p>" + esc(section.body || "") + "</p></div>" +
        '<a class="btn btn-small" href="#/labs/' + esc(section.labId) + '">Open lab ' + icon("arrow", 14) + "</a></aside>";
    }
    return "";
  }

  function renderCheckList(lesson) {
    const checks = state.checks[lesson.id] || [];
    const steps = lesson.lab.steps.map(function (step, index) {
      const id = "check-" + lesson.id + "-" + index;
      return '<li class="check-item"><input type="checkbox" id="' + id + '" data-check="' + lesson.id + '" data-check-index="' + index + '"' + (checks[index] ? " checked" : "") + ">" +
        '<label for="' + id + '"><span class="check-box">' + icon("check", 13) + '</span><span class="check-text">' + step + "</span></label></li>";
    }).join("");
    return '<ul class="check-list">' + steps + "</ul>" +
      '<div class="lab-success"><strong>Done when</strong><span>' + lesson.lab.success + "</span></div>";
  }

  function renderQuiz(lesson) {
    const answers = state.quiz[lesson.id] || [];
    const items = lesson.quiz.map(function (item, qi) {
      const selected = answers[qi];
      const answered = Number.isInteger(selected);
      const isCorrect = answered && selected === item.answer;
      const opts = item.options.map(function (option, oi) {
        let cls = "quiz-opt";
        if (answered) {
          if (oi === item.answer) cls += " is-correct";
          else if (oi === selected) cls += " is-wrong";
        }
        const mark = answered && oi === item.answer ? "✓" : answered && oi === selected ? "×" : "";
        return '<button class="' + cls + '" type="button" data-action="quiz-answer" data-quiz="' + lesson.id + '" data-q="' + qi + '" data-opt="' + oi + '" aria-pressed="' + (selected === oi ? "true" : "false") + '">' +
          '<span class="opt-key">' + "ABCD".charAt(oi) + "</span><span>" + option + '</span><span class="opt-mark" aria-hidden="true">' + mark + "</span></button>";
      }).join("");
      let feedback = "";
      if (answered) {
        feedback = '<div class="quiz-feedback ' + (isCorrect ? "" : "is-wrong") + '" role="status"><strong>' + (isCorrect ? "Correct" : "Not quite — " + "the right answer is " + "ABCD".charAt(item.answer)) + "</strong>" + item.why + "</div>";
      }
      return '<div class="quiz-item"><p class="quiz-q"><span class="q-num">Q' + (qi + 1) + "</span>" + item.q + '</p><div class="quiz-options">' + opts + "</div>" + feedback + "</div>";
    }).join("");
    return items;
  }

  function renderLesson(id) {
    const lesson = LESSON_BY_ID.get(id);
    if (!lesson) return renderNotFound();
    const meta = getWeekMeta(lesson.week);
    const index = LESSON_INDEX.get(id);
    const prev = index > 0 ? LESSONS[index - 1] : null;
    const next = index < LESSONS.length - 1 ? LESSONS[index + 1] : null;
    const complete = !!state.completed[id];
    const typeLabel = lesson.type === "build" ? "Weekly build" : lesson.type === "review" ? "Final review" : "Concept";
    const note = state.notes[id] || "";
    const sections = lesson.sections.map(renderSection).join("");
    const sources = lesson.sources.map(function (source) {
      return '<li><a href="' + esc(source.url) + '" target="_blank" rel="noopener noreferrer">' + esc(source.label) + " ↗</a></li>";
    }).join("");
    const checks = state.checks[id] || [];
    const labDone = lesson.lab.steps.reduce(function (sum, _, i) { return sum + (checks[i] ? 1 : 0); }, 0);

    return '<div class="course-layout page">' +
      renderSidebar(id) +
      '<div class="page-inner"><article class="lesson-main fade-in" data-lesson-page="' + id + '">' +
        '<button class="btn btn-small sidebar-toggle" type="button" data-action="open-sidebar" aria-controls="course-sidebar">' + icon("list", 15) + " Course outline</button>" +
        '<nav class="lesson-crumbs" aria-label="Breadcrumb"><a href="#/">Overview</a><span class="sep">/</span><span>Week ' + lesson.week + " · " + esc(meta.title) + '</span><span class="sep">/</span><span>Day ' + lesson.day + "</span></nav>" +
        '<header class="lesson-head">' +
          '<div class="lesson-kicker"><span class="pill pill--moss">Day ' + String(lesson.day).padStart(2, "0") + '</span><span class="pill">' + esc(typeLabel) + '</span><span class="pill">' + esc(lesson.kicker) + "</span></div>" +
          '<h1 class="lesson-title">' + esc(lesson.title) + "</h1>" +
          '<p class="lesson-sub">' + esc(lesson.subtitle) + "</p>" +
          '<ul class="lesson-meta"><li>' + icon("clock", 14) + " " + lesson.minutes + " min</li><li>" + icon("book", 14) + " Lesson " + (index + 1) + " of " + LESSONS.length + "</li><li>" + esc(META.adkVersion) + " verified</li></ul>" +
        "</header>" +
        '<section class="objectives" aria-labelledby="obj-title"><h2 id="obj-title">By the end of this day</h2><ol>' + lesson.objectives.map(function (o) { return "<li>" + o + "</li>"; }).join("") + "</ol></section>" +
        sections +
        '<section class="lab-card" aria-labelledby="lab-title"><div class="lab-card-head"><div><p class="eyebrow" style="margin-bottom:8px">Hands-on</p><h2 id="lab-title">' + esc(lesson.lab.title) + '</h2></div><span class="pill pill--moss" data-lab-progress="' + id + '">' + labDone + "/" + lesson.lab.steps.length + " steps</span></div>" +
          "<p>" + lesson.lab.intro + "</p>" + renderCheckList(lesson) + "</section>" +
        '<section class="quiz-card" aria-labelledby="quiz-title"><p class="eyebrow" style="margin-bottom:8px">Check yourself</p><h2 id="quiz-title">Three questions, immediate feedback.</h2><p class="quiz-intro">Pick an answer to see why. Change it if you learn something; your progress saves locally.</p><div data-quiz-wrap="' + id + '">' + renderQuiz(lesson) + "</div></section>" +
        '<section class="notes-card" aria-labelledby="notes-title"><h2 id="notes-title">Field notes</h2><p class="quiz-intro">What broke? What surprised you? What would you test next? Saved in this browser.</p>' +
          '<label class="skip-link" for="notes-' + id + '">Field notes for ' + esc(lesson.title) + '</label><textarea id="notes-' + id + '" data-note="' + id + '" placeholder="Write the trace you want to remember…">' + esc(note) + "</textarea>" +
          '<div class="notes-meta"><span>Private to this browser · export from the Capstone page</span><span class="saved" data-note-status="' + id + '">' + (note ? "Saved locally" : "Not saved yet") + "</span></div></section>" +
        '<aside class="takeaway"><span class="tk-label">Takeaway</span><p>' + esc(lesson.takeaway) + "</p></aside>" +
        '<section class="sources-card"><h2>Primary sources for this day</h2><ul>' + sources + "</ul></section>" +
        '<div class="lesson-actions"><button class="btn complete-btn ' + (complete ? "is-done" : "") + ' js-complete-btn" type="button" data-action="toggle-complete" data-lesson="' + id + '" aria-pressed="' + (complete ? "true" : "false") + '">' + (complete ? icon("check", 15) + " Completed" : "Mark lesson complete") + '</button><p class="hint">Marking complete updates your course progress. Quiz answers and lab steps are tracked separately.</p></div>' +
        '<nav class="lesson-nav" aria-label="Lesson navigation">' +
          (prev ? '<a href="#/lesson/' + prev.id + '"><span class="nav-dir">← Previous · Day ' + prev.day + '</span><span class="nav-title">' + esc(prev.title) + "</span></a>" : '<span class="spacer"></span>') +
          (next ? '<a class="next" href="#/lesson/' + next.id + '"><span class="nav-dir">Next · Day ' + next.day + ' →</span><span class="nav-title">' + esc(next.title) + "</span></a>" : '<a class="next" href="#/capstone"><span class="nav-dir">Next →</span><span class="nav-title">Open the capstone</span></a>') +
        "</nav>" +
      "</article></div></div>";
  }

  /* ----------------------------------------------------------------------
     Labs page shell
     ---------------------------------------------------------------------- */
  function renderLabsPage(labId) {
    const labs = window.ADK_LABS ? window.ADK_LABS.list() : [];
    if (!labs.length) return renderNotFound();
    const active = labs.find(function (lab) { return lab.id === labId; }) || labs[0];
    const tabs = labs.map(function (lab, index) {
      return '<a class="lab-tab ' + (lab.id === active.id ? "is-active" : "") + '" href="#/labs/' + lab.id + '"><span class="tab-num">0' + (index + 1) + "</span>" + esc(lab.name) + "</a>";
    }).join("");
    return '<div class="page fade-in">' +
      '<header class="page-head"><p class="eyebrow">Interactive labs</p><h1>Break the system on purpose.</h1>' +
      "<p class=\"lede\">Six browser labs that make ADK's runtime visible. No API key, no install, no fake progress: every lab is a deterministic concept simulator with a resettable state.</p></header>" +
      '<nav class="lab-tabs" aria-label="Interactive labs">' + tabs + "</nav>" +
      '<div class="lab-stage" id="lab-stage" data-lab="' + esc(active.id) + '"></div>' +
    "</div>";
  }

  /* ----------------------------------------------------------------------
     Capstone
     ---------------------------------------------------------------------- */
  function capstoneDiagram() {
    const nodes = [
      { id: "customer", label: "customer", sub: "message", x: 8, y: 176, w: 80, h: 56, cls: "" },
      { id: "normalize", label: "normalize", sub: "function", x: 112, y: 176, w: 108, h: 56, cls: "c-fn" },
      { id: "check_order", label: "check_order", sub: "retry ×3", x: 250, y: 42, w: 126, h: 48, cls: "c-fn" },
      { id: "check_policy", label: "check_policy", sub: "threshold $150", x: 250, y: 176, w: 126, h: 48, cls: "c-fn" },
      { id: "check_risk", label: "check_risk", sub: "fraud flags", x: 250, y: 310, w: 126, h: 48, cls: "c-fn" },
      { id: "join", label: "JoinNode", sub: "fan-in", x: 408, y: 170, w: 78, h: 64, cls: "c-join" },
      { id: "router", label: "risk_router", sub: "code decision", x: 516, y: 168, w: 118, h: 68, cls: "c-fn" },
      { id: "auto_refund", label: "auto_refund", sub: "≤ $150 · eligible", x: 664, y: 32, w: 140, h: 52, cls: "c-fn" },
      { id: "request_approval", label: "request_approval", sub: "HITL · pause", x: 664, y: 170, w: 140, h: 52, cls: "c-human" },
      { id: "deny_refund", label: "deny_refund", sub: "ineligible / flagged", x: 664, y: 308, w: 140, h: 52, cls: "c-fn" },
      { id: "compose_reply", label: "compose_reply", sub: "LLM · writes reply", x: 842, y: 168, w: 126, h: 68, cls: "c-llm" }
    ];
    const edges = [
      "M88,204 H110",
      "M220,196 C236,196 234,66 248,66",
      "M220,204 H248",
      "M220,212 C236,212 234,334 248,334",
      "M376,66 C394,66 394,184 438,188",
      "M376,200 H406",
      "M376,334 C394,334 394,220 438,216",
      "M486,202 H514",
      "M634,192 C648,192 650,58 662,58",
      "M634,202 H662",
      "M634,212 C648,212 650,334 662,334",
      "M804,58 C822,58 820,190 840,190",
      "M804,196 H840",
      "M804,334 C822,334 820,214 840,214"
    ];
    const svgNodes = nodes.map(function (n) {
      const cx = n.x + n.w / 2;
      const cy = n.y + n.h / 2;
      return '<g class="c-node ' + n.cls + '" data-cap-node="' + n.id + '"><rect x="' + n.x + '" y="' + n.y + '" width="' + n.w + '" height="' + n.h + '"/>' +
        '<text x="' + cx + '" y="' + (cy - 6) + '">' + esc(n.label) + "</text>" +
        '<text class="sub" x="' + cx + '" y="' + (cy + 9) + '">' + esc(n.sub) + "</text></g>";
    }).join("");
    const svgEdges = edges.map(function (d) { return '<path class="c-edge" d="' + d + '" marker-end="url(#cap-arrow)"/>'; }).join("");
    return '<svg class="cap-svg" viewBox="0 0 976 392" role="img" aria-label="Capstone graph: customer message goes to normalize, then three parallel checks—order, policy, and risk—join into a code router. The router sends eligible refunds under 150 dollars to auto_refund, larger or flagged eligible refunds to a human approval pause, and ineligible requests to deny_refund. All paths end at compose_reply, the only LLM node that writes the customer answer.">' +
      '<defs><marker id="cap-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#b8ae98"/></marker></defs>' +
      svgEdges + svgNodes + "</svg>";
  }

  function capstoneProgress() {
    const total = META.capstone.checklist.length;
    const done = META.capstone.checklist.reduce(function (sum, _, index) { return sum + (state.capstone[index] ? 1 : 0); }, 0);
    return { total: total, done: done };
  }

  function renderCapstone() {
    const c = META.capstone;
    const prog = capstoneProgress();
    const deliverables = c.deliverables.map(function (item, index) {
      return '<article class="deliverable"><span class="d-index">DELIVERABLE 0' + (index + 1) + "</span><h3>" + esc(item.title) + "</h3><p>" + rich(item.body) + "</p></article>";
    }).join("");
    const checklist = c.checklist.map(function (item, index) {
      const id = "cap-check-" + index;
      return '<li class="check-item"><input type="checkbox" id="' + id + '" data-cap-check="' + index + '"' + (state.capstone[index] ? " checked" : "") + ">" +
        '<label for="' + id + '"><span class="check-box">' + icon("check", 13) + '</span><span class="check-text">' + rich(item) + "</span></label></li>";
    }).join("");
    const rubric = c.rubric.map(function (row) {
      return "<tr><td>" + esc(row.criterion) + '</td><td><span class="rubric-weight">' + esc(row.weight) + "</span></td><td><ol class=\"rubric-levels\">" +
        row.levels.map(function (level) { return "<li>" + esc(level) + "</li>"; }).join("") + "</ol></td></tr>";
    }).join("");
    const stretch = c.stretch.map(function (item) { return "<li>" + rich(item) + "</li>"; }).join("");

    return '<div class="page fade-in">' +
      '<section class="cap-hero"><div><p class="eyebrow">Capstone · Weeks 1–4</p><h1>' + esc(c.name) + '</h1><p class="lede">' + rich(c.pitch) + "</p></div>" +
      '<aside class="cap-brief"><h2>The scenario</h2><p>' + rich(c.scenario) + "</p><p><strong>Rule of the build:</strong> models may reason and write; code enforces money, thresholds, and approvals.</p></aside></section>" +
      '<section class="cap-map" aria-labelledby="cap-map-title"><div class="cap-map-head"><h2 id="cap-map-title">Target architecture</h2><span>one model at the end · human before large refunds</span></div>' +
        '<div class="diagram-scroll">' + capstoneDiagram() + "</div>" +
        '<ul class="cap-legend"><li><span class="legend-swatch" style="background:#e5edf3;border-color:#2c5b88"></span>deterministic code</li><li><span class="legend-swatch llm"></span>LLM node</li><li><span class="legend-swatch paused"></span>human pause</li><li><span class="legend-swatch" style="background:#f1ead7;border-color:#b7861d"></span>fan-in</li></ul></section>' +
      '<section class="cap-section"><p class="eyebrow">Deliverables</p><h2>Six artifacts, one demo.</h2><p class="section-sub">A passing capstone is not “the agent answered once.” It is evidence a reviewer can inspect without you in the room.</p><div class="deliverable-grid">' + deliverables + "</div></section>" +
      '<section class="cap-section" id="checklist"><p class="eyebrow">Definition of done</p><h2>Capstone checklist</h2><p class="section-sub">Tick only what you can demonstrate live. Progress stores in your browser and exports with your report.</p>' +
        '<div class="cap-progress"><div class="cap-progress-track"><span data-cap-fill style="width:' + (prog.total ? (prog.done / prog.total) * 100 : 0) + '%"></span></div><span class="cap-progress-label" data-cap-label>' + prog.done + " / " + prog.total + " complete</span></div>" +
        '<ul class="cap-checklist">' + checklist + "</ul></section>" +
      '<section class="cap-section"><p class="eyebrow">Scoring</p><h2>Rubric</h2><p class="section-sub">Score each axis from 1 to 4 using the evidence you can show. 3 is a shippable capstone; 4 adds adversarial coverage and clear residual-risk thinking.</p>' +
        '<div class="table-wrap"><table class="rubric-table"><thead><tr><th>Criterion</th><th>Weight</th><th>1 → 4</th></tr></thead><tbody>' + rubric + "</tbody></table></div></section>" +
      '<section class="cap-section"><p class="eyebrow">Optional stretch</p><h2>If the core is done and proven.</h2><ul class="stretch-list">' + stretch + "</ul></section>" +
      '<div class="cap-export"><button class="btn btn-primary" type="button" data-action="export-report">' + icon("download", 15) + ' Export progress report</button><button class="btn btn-danger" type="button" data-action="reset-progress">' + icon("reset", 15) + ' Reset local progress</button><p>Report includes completions, quiz scores, capstone checklist, and field notes as Markdown.</p></div>' +
    "</div>";
  }

  function updateCapstoneUI() {
    const prog = capstoneProgress();
    document.querySelectorAll("[data-cap-fill]").forEach(function (el) {
      el.style.width = (prog.total ? (prog.done / prog.total) * 100 : 0) + "%";
    });
    document.querySelectorAll("[data-cap-label]").forEach(function (el) {
      el.textContent = prog.done + " / " + prog.total + " complete";
    });
  }

  /* ----------------------------------------------------------------------
     Research
     ---------------------------------------------------------------------- */
  function hostOf(url) {
    if (!url || url.charAt(0) === "#") return "this course";
    try { return new URL(url).hostname.replace(/^www\./, ""); } catch (error) { return ""; }
  }

  function renderResearch() {
    const r = META.research;
    const stats = [
      { v: META.adkVersion, l: "current google-adk on PyPI · Dec 31, 2026" },
      { v: "May 19, 2026", l: "ADK Python 2.0 general availability" },
      { v: "22,898", l: "GitHub stars · google/adk-python · Dec 31, 2026" },
      { v: "5", l: "languages listed for ADK 2.0" },
      { v: "45+", l: "official doc pages fetched and reviewed" },
      { v: "60", l: "quiz checks in this course" }
    ].map(function (s) { return '<div class="research-stat"><strong>' + esc(s.v) + "</strong><span>" + esc(s.l) + "</span></div>"; }).join("");

    const method = r.method.map(function (item) { return "<li>" + rich(item) + "</li>"; }).join("");
    const findings = r.findings.map(function (f) {
      return '<article class="finding-card"><span class="f-tag">' + esc(f.tag) + "</span><h3>" + esc(f.title) + "</h3><p>" + rich(f.body) + '</p><span class="f-source">' + esc(f.source) + "</span></article>";
    }).join("");
    const stale = r.stale.map(function (s) {
      return '<article class="stale-card"><span class="stale-tag">Stale claim</span><p class="stale-claim">' + rich(s.claim) + '</p><p class="stale-reality"><strong>Reality:</strong> ' + rich(s.reality) + "</p></article>";
    }).join("");
    const sources = r.sources.map(function (group, gi) {
      const items = group.items.map(function (item) {
        return '<li><a href="' + esc(item.url) + '"' + (item.url.charAt(0) === "#" ? "" : ' target="_blank" rel="noopener noreferrer"') + ">" + esc(item.label) + (item.url.charAt(0) === "#" ? "" : " ↗") + '</a><span class="source-host">' + esc(hostOf(item.url)) + '</span><p class="source-note">' + esc(item.note) + "</p></li>";
      }).join("");
      return '<details class="sources-group"' + (gi < 2 ? " open" : "") + '><summary><span>' + esc(group.group) + '</span><span class="count">' + group.items.length + " sources</span></summary><ul class=\"source-list\">" + items + "</ul></details>";
    }).join("");

    return '<div class="page fade-in">' +
      '<header class="page-head"><p class="eyebrow">Research dossier · verified ' + esc(META.verified) + '</p><h1>' + esc(r.headline) + '</h1><p class="lede">' + esc(r.lede) + "</p></header>" +
      '<div class="research-stats">' + stats + "</div>" +
      '<section class="cap-section"><p class="eyebrow">Method</p><h2>How the evidence was gathered.</h2><ol class="method-list">' + method + "</ol></section>" +
      '<section class="cap-section"><p class="eyebrow">Eight findings that shaped the course</p><h2>What the research says.</h2><div class="finding-grid">' + findings + "</div></section>" +
      '<section class="cap-section"><p class="eyebrow">Source hygiene</p><h2>Claims that are already stale.</h2><p class="section-sub">ADK moved fast in 2026. Treat any tutorial that does not name its version and date as a lead, not a source of truth.</p><div class="stale-grid">' + stale + "</div></section>" +
      '<section class="cap-section"><p class="eyebrow">References</p><h2>Sources</h2><p class="section-sub">Primary documentation first, then codelabs, release metadata, and independent analysis. All links verified December 31, 2026.</p>' + sources + "</section>" +
      '<aside class="callout callout--tip"><div class="callout-label">Version note</div><h3>This course pins ADK Python 2.17.1 and flags version-sensitive behavior.</h3><p>ADK 2.0 GA was May 19, 2026. Releases continue at a rapid cadence. Before running the labs in your own environment, install the pinned version. Before upgrading, read the release notes and run your eval suite. For 1.x projects, ADK 1.40.0 remains available, but new work should start on 2.x.</p></aside>' +
    "</div>";
  }

  function renderNotFound() {
    return '<div class="page fade-in"><div class="empty-state"><p class="eyebrow" style="justify-content:center">404 · Off the graph</p><h2>That route has no edge.</h2><p>The page or lab you asked for does not exist.</p><a class="btn btn-primary" href="#/">Back to the overview</a></div></div>';
  }

  /* ----------------------------------------------------------------------
     Report export
     ---------------------------------------------------------------------- */
  function buildReport() {
    const lines = [];
    const done = completedCount();
    const correct = quizCorrectCount();
    const asked = quizAskedCount();
    const cap = capstoneProgress();
    lines.push("# ADK Field Guide — Progress Report");
    lines.push("");
    lines.push("- Generated: " + new Date().toISOString().slice(0, 10));
    lines.push("- Course target: ADK Python " + META.adkVersion + " (verified " + META.verified + ")");
    lines.push("- Lessons complete: " + done + " / " + LESSONS.length);
    lines.push("- Quiz checks correct: " + correct + " / " + LESSONS.reduce(function (s, l) { return s + l.quiz.length; }, 0) + " (" + asked + " answered)");
    lines.push("- Capstone checklist: " + cap.done + " / " + cap.total);
    lines.push("");
    lines.push("## Weekly progress");
    lines.push("");
    WEEKS.forEach(function (week) {
      const meta = getWeekMeta(week.n);
      lines.push("### Week " + week.n + " — " + meta.title + " (" + weekDone(week.n) + "/5)");
      week.days.forEach(function (day) {
        const mark = state.completed[day.id] ? "x" : " ";
        lines.push("- [" + mark + "] Day " + day.day + ": " + day.title);
      });
      lines.push("");
    });
    lines.push("## Capstone checklist");
    lines.push("");
    META.capstone.checklist.forEach(function (item, index) {
      lines.push("- [" + (state.capstone[index] ? "x" : " ") + "] " + item);
    });
    lines.push("");
    lines.push("## Field notes");
    lines.push("");
    let hasNotes = false;
    LESSONS.forEach(function (lesson) {
      const note = (state.notes[lesson.id] || "").trim();
      if (!note) return;
      hasNotes = true;
      lines.push("### Day " + lesson.day + " — " + lesson.title);
      lines.push("");
      lines.push(note);
      lines.push("");
    });
    if (!hasNotes) lines.push("_No field notes recorded._");
    lines.push("");
    lines.push("---");
    lines.push("Generated locally from browser storage. No data left this device.");
    return lines.join("\n");
  }

  function downloadReport() {
    const blob = new Blob([buildReport()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "adk-field-guide-progress.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    toast("Progress report downloaded.");
  }

  /* ----------------------------------------------------------------------
     Event handlers
     ---------------------------------------------------------------------- */
  const noteTimers = {};

  function toggleComplete(lessonId) {
    state.completed[lessonId] = !state.completed[lessonId];
    if (!state.completed[lessonId]) delete state.completed[lessonId];
    state.lastLesson = lessonId;
    saveState();
    updateChrome();
    const btn = document.querySelector(".js-complete-btn");
    if (btn) {
      const done = !!state.completed[lessonId];
      btn.classList.toggle("is-done", done);
      btn.setAttribute("aria-pressed", done ? "true" : "false");
      btn.innerHTML = done ? icon("check", 15) + " Completed" : "Mark lesson complete";
    }
    const sidebar = document.querySelector('.side-lesson[data-lesson="' + lessonId + '"]');
    if (sidebar) {
      sidebar.classList.toggle("is-done", !!state.completed[lessonId]);
      const dot = sidebar.querySelector(".side-dot");
      if (dot) dot.innerHTML = state.completed[lessonId] ? icon("check", 11) : String(LESSON_BY_ID.get(lessonId).day).padStart(2, "0");
    }
    if (state.completed[lessonId]) {
      const lesson = LESSON_BY_ID.get(lessonId);
      const remaining = lesson.quiz.reduce(function (sum, item, i) {
        return sum + ((state.quiz[lessonId] || [])[i] === item.answer ? 0 : 1);
      }, 0);
      toast(remaining === 0 ? "Day " + lesson.day + " complete." : "Day " + lesson.day + " marked complete · " + remaining + " quiz check" + (remaining === 1 ? "" : "s") + " open.");
    }
  }

  function answerQuiz(lessonId, qIndex, optionIndex) {
    const lesson = LESSON_BY_ID.get(lessonId);
    if (!lesson) return;
    if (!state.quiz[lessonId]) state.quiz[lessonId] = [];
    state.quiz[lessonId][qIndex] = optionIndex;
    saveState();
    const wrap = document.querySelector('[data-quiz-wrap="' + lessonId + '"]');
    if (wrap) wrap.innerHTML = renderQuiz(lesson);
    updateChrome();
  }

  function copyCode(button) {
    const card = button.closest(".code-card");
    const code = card ? card.querySelector("code") : null;
    if (!code) return;
    const text = code.textContent;
    const done = function () {
      const original = button.innerHTML;
      button.innerHTML = icon("check", 12) + " Copied";
      toast("Code copied to clipboard.");
      window.setTimeout(function () { button.innerHTML = original; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text, done); });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); done(); } catch (error) { toast("Copy failed. Select the code manually."); }
    area.remove();
  }

  function handleClick(event) {
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) {
      const navLink = event.target.closest("#topnav a");
      if (navLink) closeMenu();
      return;
    }
    const action = actionEl.dataset.action;
    if (action === "toggle-complete") {
      toggleComplete(actionEl.dataset.lesson);
    } else if (action === "quiz-answer") {
      answerQuiz(actionEl.dataset.quiz, Number(actionEl.dataset.q), Number(actionEl.dataset.opt));
    } else if (action === "copy-code") {
      copyCode(actionEl);
    } else if (action === "scroll-live") {
      scrollToLiveAgent();
    } else if (action === "chat-send") {
      sendChatFromInput();
    } else if (action === "chat-prompt") {
      sendChatMessage(actionEl.dataset.prompt);
    } else if (action === "chat-reset") {
      resetChat();
    } else if (action === "chat-approval") {
      resumeChatDecision(actionEl.dataset.value);
    } else if (action === "open-sidebar") {
      const sidebar = document.querySelector(".course-sidebar");
      const scrim = document.querySelector(".sidebar-scrim");
      if (sidebar) sidebar.classList.add("is-open");
      if (scrim) scrim.classList.add("is-open");
      const close = sidebar ? sidebar.querySelector("[data-action='close-sidebar']") : null;
      if (close) close.focus();
    } else if (action === "close-sidebar") {
      closeSidebar();
    } else if (action === "export-report") {
      downloadReport();
    } else if (action === "reset-progress") {
      if (window.confirm("Reset all local progress, quiz answers, lab checks, capstone checks, and field notes? This cannot be undone.")) {
        state = defaultState();
        saveState();
        render(true);
        toast("Local progress reset.");
      }
    }
  }

  function handleChange(event) {
    const check = event.target.closest("[data-check]");
    if (check) {
      const lessonId = check.dataset.check;
      const index = Number(check.dataset.checkIndex);
      if (!state.checks[lessonId]) state.checks[lessonId] = [];
      state.checks[lessonId][index] = check.checked;
      saveState();
      updateChrome();
      return;
    }
    const cap = event.target.closest("[data-cap-check]");
    if (cap) {
      const index = Number(cap.dataset.capCheck);
      state.capstone[index] = cap.checked;
      if (!cap.checked) delete state.capstone[index];
      saveState();
      updateCapstoneUI();
      return;
    }
  }

  function handleInput(event) {
    const note = event.target.closest("[data-note]");
    if (!note) return;
    const id = note.dataset.note;
    state.notes[id] = note.value;
    const status = document.querySelector('[data-note-status="' + id + '"]');
    if (status) status.textContent = "Saving…";
    window.clearTimeout(noteTimers[id]);
    noteTimers[id] = window.setTimeout(function () {
      saveState();
      if (status) status.textContent = "Saved locally";
    }, 350);
  }

  function handleKeydown(event) {
    if (event.key === "Enter" && !event.shiftKey && event.target.closest("[data-chat-input]")) {
      event.preventDefault();
      sendChatFromInput();
      return;
    }
    if (event.key === "Escape") {
      closeMenu();
      closeSidebar();
    }
  }

  /* ----------------------------------------------------------------------
     Render + boot
     ---------------------------------------------------------------------- */
  let firstRender = true;

  function render(fromHashChange) {
    const route = parseHash();
    const app = document.getElementById("main");
    if (!app) return;
    closeMenu();
    closeSidebar();

    if (route.name === "home") {
      setActiveNav("home");
      app.innerHTML = renderHome();
    } else if (route.name === "lesson") {
      setActiveNav("course");
      app.innerHTML = renderLesson(route.id);
      const lesson = LESSON_BY_ID.get(route.id);
      if (lesson) {
        state.lastLesson = lesson.id;
        saveState();
      }
    } else if (route.name === "labs") {
      setActiveNav("labs");
      app.innerHTML = renderLabsPage(route.id);
      const activeLab = document.querySelector("#lab-stage");
      if (activeLab && window.ADK_LABS) {
        window.ADK_LABS.mount(activeLab.dataset.lab, activeLab);
      }
    } else if (route.name === "capstone") {
      setActiveNav("capstone");
      app.innerHTML = renderCapstone();
    } else if (route.name === "research") {
      setActiveNav("research");
      app.innerHTML = renderResearch();
    } else {
      setActiveNav("");
      app.innerHTML = renderNotFound();
    }

    updateChrome();
    updateChatUI();
    if (route.name === "capstone") updateCapstoneUI();
    const rootEl = document.documentElement;
    const previousBehavior = rootEl.style.scrollBehavior;
    rootEl.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    rootEl.style.scrollBehavior = previousBehavior;
    if (!firstRender) app.focus({ preventScroll: true });
    if (fromHashChange) document.title = pageTitle(route);
    firstRender = false;
  }

  function pageTitle(route) {
    if (route.name === "home") return "ADK Field Guide — four-week interactive ADK course";
    if (route.name === "lesson") {
      const lesson = LESSON_BY_ID.get(route.id);
      return lesson ? lesson.title + " · ADK Field Guide" : "ADK Field Guide";
    }
    if (route.name === "labs") return "Interactive Labs · ADK Field Guide";
    if (route.name === "capstone") return "Capstone · ADK Field Guide";
    if (route.name === "research") return "Research dossier · ADK Field Guide";
    return "ADK Field Guide";
  }

  function boot() {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
    document.addEventListener("click", handleClick);
    document.addEventListener("change", handleChange);
    document.addEventListener("input", handleInput);
    document.addEventListener("keydown", handleKeydown);

    const menuBtn = document.getElementById("menu-toggle");
    if (menuBtn) {
      menuBtn.addEventListener("click", function () {
        const nav = document.getElementById("topnav");
        if (!nav) return;
        const open = nav.classList.toggle("is-open");
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
        menuBtn.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      });
    }

    window.addEventListener("hashchange", function () { render(true); });
    if (!window.location.hash) {
      window.history.replaceState(null, "", "#/");
    }
    render(false);
    document.title = pageTitle(parseHash());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
