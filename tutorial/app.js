/* ADK Field Guide — routing, rendering, persistence, and lesson interactions. */
(function () {
  "use strict";

  var COURSE = window.ADK_COURSE;
  var STORE_KEY = "adk-field-guide-v1";
  var THEME_KEY = "adk-field-guide-theme";
  var lessons = COURSE.lessons;
  var lessonById = {};
  lessons.forEach(function (l) { lessonById[l.id] = l; });

  function defaultState() {
    return { completed: [], quiz: {}, notes: {} };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      return {
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
        quiz: parsed.quiz && typeof parsed.quiz === "object" ? parsed.quiz : {},
        notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {}
      };
    } catch (e) {
      return defaultState();
    }
  }

  var state = loadState();

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable */ }
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () { el.classList.remove("show"); }, 2200);
  }
  window.showToast = showToast;

  function codeBlock(lang, title, code, caption) {
    return (
      '<div class="block">' +
        '<div class="code-block">' +
          '<div class="code-head">' +
            '<div class="code-title"><span class="code-dots"><i></i><i></i><i></i></span>' +
              '<span class="code-lang">' + esc(lang) + '</span><span>' + esc(title) + '</span></div>' +
            '<button class="copy-btn" type="button">Copy</button>' +
          '</div>' +
          '<pre><code>' + esc(code) + '</code></pre>' +
        '</div>' +
        (caption ? '<div class="code-caption">' + caption + '</div>' : '') +
      '</div>'
    );
  }

  function isDone(id) { return state.completed.indexOf(id) !== -1; }
  function doneCount() { return state.completed.filter(function (id) { return !!lessonById[id]; }).length; }
  function pct() { return lessons.length ? Math.round((doneCount() / lessons.length) * 100) : 0; }
  function nextLesson() { return lessons.filter(function (l) { return !isDone(l.id); })[0] || lessons[0]; }

  function weekFor(id) {
    return COURSE.weeks.filter(function (w) { return w.id === id; })[0];
  }
  function weekLessons(weekId) {
    return lessons.filter(function (l) { return l.week === weekId; });
  }
  function indexOfLesson(id) {
    for (var i = 0; i < lessons.length; i++) if (lessons[i].id === id) return i;
    return -1;
  }

  /* ---------- Sidebar ---------- */
  function renderSidebar(activeLessonId) {
    var done = doneCount();
    var total = lessons.length;
    var p = pct();
    var next = nextLesson();

    var progressEl = document.getElementById("sidebar-progress");
    if (progressEl) {
      progressEl.innerHTML =
        '<div class="sp-row"><span class="sp-label">Course progress</span><span class="sp-value">' + done + ' / ' + total + '</span></div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + p + '%"></div></div>' +
        '<div class="sp-hint">' + (done === total ? '<strong>Course complete.</strong> Review or build the capstone.' : 'Next up: <strong>' + esc(next.title) + '</strong>') + '</div>';
    }

    var navEl = document.getElementById("lesson-nav");
    if (!navEl) return;
    var html = "";
    COURSE.weeks.forEach(function (w) {
      var wl = weekLessons(w.id);
      var wd = wl.filter(function (l) { return isDone(l.id); }).length;
      html += '<div class="nav-week">' +
        '<div class="nav-week-head"><span class="nav-week-title">Week ' + w.id + ' · ' + esc(w.title) + '</span><span class="nav-week-count">' + wd + '/' + wl.length + '</span></div>';
      wl.forEach(function (l) {
        var classes = "nav-lesson" + (isDone(l.id) ? " done" : "") + (l.id === activeLessonId ? " active" : "");
        html += '<a class="' + classes + '" href="#lesson/' + l.id + '" data-nav-lesson="' + l.id + '">' +
          '<span class="nav-dot" aria-hidden="true">' + (isDone(l.id) ? "✓" : "") + '</span>' +
          '<span class="nav-lesson-body"><span class="nav-lesson-k">DAY ' + l.day + ' · ' + esc(l.kicker) + '</span><span class="nav-lesson-t">' + esc(l.title) + '</span></span>' +
        '</a>';
      });
      html += '</div>';
    });
    navEl.innerHTML = html;
  }

  /* ---------- Overview ---------- */
  function renderOverview(view) {
    var done = doneCount();
    var total = lessons.length;
    var p = pct();
    var next = nextLesson();
    var cta = done === 0 ? "Start with Day 1" : done === total ? "Review first lesson" : "Continue where you left off";
    var circ = 2 * Math.PI * 64;

    var weekCards = COURSE.weeks.map(function (w) {
      var wl = weekLessons(w.id);
      var wd = wl.filter(function (l) { return isDone(l.id); }).length;
      var wp = wl.length ? Math.round((wd / wl.length) * 100) : 0;
      var first = wl[0];
      return '<a class="week-card" href="#lesson/' + first.id + '" data-week="' + w.roman + '">' +
        '<div class="week-card-top"><span class="week-tag">' + esc(w.label) + ' · ' + esc(w.theme) + '</span><span class="week-status">' + wd + ' / ' + wl.length + ' done</span></div>' +
        '<h3>' + esc(w.title) + '</h3>' +
        '<p>' + esc(w.blurb) + '</p>' +
        '<div class="mini-progress"><i style="width:' + wp + '%"></i></div>' +
        '<div class="week-card-foot"><span class="week-outcome">' + esc(w.outcome) + '</span><span class="week-arrow" aria-hidden="true">→</span></div>' +
      '</a>';
    }).join("");

    view.innerHTML =
      '<div class="view-enter">' +
        '<section class="hero">' +
          '<div>' +
            '<span class="eyebrow">Interactive field guide · ADK 2.x</span>' +
            '<h1>Build agents that <em>survive production.</em></h1>' +
            '<p class="hero-lede">Four weeks, twenty lessons, one evolving capstone. Start with a single tool-using agent, then add deterministic graphs, bounded autonomy, evaluation, and a deployment plan that you can defend.</p>' +
            '<div class="hero-actions">' +
              '<a class="btn btn-primary" href="#lesson/' + next.id + '">' + cta + ' →</a>' +
              '<a class="btn btn-secondary" href="#playground">Open the blueprint lab</a>' +
              '<a class="btn btn-ghost" href="#sources">See the research</a>' +
            '</div>' +
            '<div class="hero-meta">' +
              '<span class="meta-chip"><strong>20</strong> lessons</span>' +
              '<span class="meta-chip"><strong>4</strong> weekly builds</span>' +
              '<span class="meta-chip"><strong>~18h</strong> hands-on</span>' +
              '<span class="meta-chip">Python · ADK 2.17.1</span>' +
            '</div>' +
          '</div>' +
          '<aside class="progress-card" aria-label="Course progress">' +
            '<div class="progress-ring-wrap">' +
              '<svg class="progress-ring" viewBox="0 0 154 154" aria-hidden="true">' +
                '<defs><linearGradient id="ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="var(--accent)"/><stop offset="100%" stop-color="var(--cyan)"/></linearGradient></defs>' +
                '<circle class="ring-bg" cx="77" cy="77" r="64"></circle>' +
                '<circle class="ring-fg" cx="77" cy="77" r="64" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + (circ * (1 - p / 100)).toFixed(2) + '"></circle>' +
              '</svg>' +
              '<div class="progress-ring-label"><strong>' + p + '%</strong><span>complete</span></div>' +
            '</div>' +
            '<h3>' + (done === total ? "You finished the guide" : "Your 4-week run") + '</h3>' +
            '<p>' + done + ' of ' + total + ' lessons done. Progress is stored only in this browser.</p>' +
            '<a class="btn btn-secondary btn-sm" href="#lesson/' + next.id + '">' + (done === total ? "Revisit Day 1" : "Open next lesson") + ' →</a>' +
          '</aside>' +
        '</section>' +

        '<div class="section-head"><div><div class="section-kicker">The route</div><h2>Four weeks, each with a build</h2><p>Every week ends with an artifact you can show. The capstone evolves each Friday.</p></div></div>' +
        '<div class="week-grid">' + weekCards + '</div>' +

        '<div class="section-head"><div><div class="section-kicker">How to use this guide</div><h2>Read, run, break, defend</h2></div></div>' +
        '<div class="how-card">' +
          '<div class="how-step"><span class="step-num">01 · LEARN</span><h4>Read the model</h4><p>Each lesson gives one mental model, a concrete code contract, and a source list. Skim less; test more.</p></div>' +
          '<div class="how-step"><span class="step-num">02 · INTERACT</span><h4>Use the widgets</h4><p>Route decisions, build schemas, simulate approvals, and inspect traces. These run locally with no key.</p></div>' +
          '<div class="how-step"><span class="step-num">03 · BUILD</span><h4>Run the lab</h4><p>Apply the lesson in the <code>labs/</code> project. A Gemini API key is needed only for live model calls.</p></div>' +
          '<div class="how-step"><span class="step-num">04 · PROVE</span><h4>Pass the gate</h4><p>Mark the lesson done only after you can point to evidence: a trace, a test, an eval result.</p></div>' +
        '</div>' +

        '<div class="note-banner"><span class="nb-icon">i</span><p><strong>Course assumptions.</strong> Python 3.11+, basic Python, and comfort with a terminal. The core path does not require Google Cloud billing. Deployment is an optional Week 4 track, and the guide flags costs and persistence choices explicitly. Research snapshot: <strong>2026-12-31</strong>, package observed at <strong>google-adk 2.17.1</strong>.</p></div>' +
      '</div>';
  }

  /* ---------- Lesson rendering ---------- */
  function renderBlock(block, lesson) {
    if (block.type === "p") {
      var p = document.createElement("p");
      p.className = "block";
      p.innerHTML = block.html;
      return p;
    }
    if (block.type === "h2") {
      var h = document.createElement("h2");
      h.textContent = block.text;
      return h;
    }
    if (block.type === "callout") {
      var markMap = { key: "◆", tip: "✓", warning: "!", danger: "×" };
      var div = document.createElement("div");
      div.className = "block callout " + (block.tone || "key");
      div.innerHTML = '<span class="co-mark" aria-hidden="true">' + (markMap[block.tone] || "◆") + '</span>' +
        '<div class="co-body"><span class="co-title">' + esc(block.title || "Key idea") + '</span><p>' + block.html + '</p></div>';
      return div;
    }
    if (block.type === "list") {
      var wrap = document.createElement("div");
      wrap.className = "block";
      var tag = block.ordered ? "ol" : "ul";
      var listHTML = '<' + tag + '>' + block.items.map(function (item) { return "<li>" + item + "</li>"; }).join("") + '</' + tag + '>';
      wrap.innerHTML = listHTML;
      return wrap;
    }
    if (block.type === "code") {
      var cwrap = document.createElement("div");
      cwrap.innerHTML = codeBlock(block.lang || "text", block.title || "", block.code || "", block.caption || "");
      return cwrap.firstElementChild;
    }
    if (block.type === "table") {
      var twrap = document.createElement("div");
      twrap.className = "block table-wrap";
      var rows = block.rows.map(function (row) {
        return "<tr>" + row.map(function (cell) { return "<td>" + cell + "</td>"; }).join("") + "</tr>";
      }).join("");
      twrap.innerHTML = "<table><thead><tr>" + block.headers.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table>";
      return twrap;
    }
    if (block.type === "lab") {
      var lab = document.createElement("div");
      lab.className = "block lab-card";
      lab.innerHTML =
        '<div class="lab-head"><span class="lab-label">Hands-on lab</span><span class="lab-time">' + esc(block.time || "") + '</span></div>' +
        '<h3>' + esc(block.title) + '</h3>' +
        '<p>' + block.intro + '</p>' +
        '<ol>' + block.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + '</ol>' +
        '<div class="lab-deliverable"><strong>Deliverable:</strong> ' + block.deliverable + '</div>';
      return lab;
    }
    if (block.type === "widget") {
      var mount = document.createElement("div");
      mount.className = "block";
      var fn = window.ADK_WIDGETS && window.ADK_WIDGETS[block.id];
      if (fn) {
        fn(mount, block, { lessonId: lesson.id });
      } else {
        mount.innerHTML = '<div class="widget"><p>Widget unavailable: ' + esc(block.id) + '</p></div>';
      }
      return mount;
    }
    var fallback = document.createElement("div");
    fallback.className = "block";
    fallback.textContent = block.text || "";
    return fallback;
  }

  function renderQuiz(lesson) {
    var wrap = document.createElement("section");
    wrap.className = "quiz";
    var prior = state.quiz[lesson.id];
    var submitted = prior && prior.submitted;
    var selected = submitted ? prior.selections || [] : [];

    var questionsHTML = lesson.quiz.map(function (q, qi) {
      var opts = q.options.map(function (opt, oi) {
        var checked = selected[qi] === oi ? " checked" : "";
        var cls = "quiz-opt";
        if (submitted) {
          if (oi === q.answer) cls += " correct";
          else if (selected[qi] === oi && oi !== q.answer) cls += " wrong";
        } else if (selected[qi] === oi) {
          cls += " selected";
        }
        return '<label class="' + cls + '" data-opt="' + oi + '">' +
          '<input type="radio" name="quiz-' + lesson.id + '-' + qi + '" value="' + oi + '"' + checked + (submitted ? " disabled" : "") + '>' +
          '<span>' + esc(opt) + '</span></label>';
      }).join("");
      return '<div class="quiz-q" data-q="' + qi + '">' +
        '<div class="quiz-q-title">' + (qi + 1) + '. ' + esc(q.q) + '</div>' +
        '<div class="quiz-options">' + opts + '</div>' +
        '<p class="quiz-explain' + (submitted ? " show" : "") + '" data-explain="' + qi + '">' + esc(q.explain) + '</p>' +
      '</div>';
    }).join("");

    var scoreText = submitted
      ? 'Score: <strong>' + (prior.score || 0) + ' / ' + lesson.quiz.length + '</strong> correct. Read the explanations.'
      : 'Answer all questions, then check. Nothing is sent anywhere.';

    wrap.innerHTML =
      '<div class="quiz-head"><h3><span class="q-mark">?</span>Check your understanding</h3></div>' +
      '<div class="quiz-sub">Immediate feedback, no scoring pressure. Retake after review.</div>' +
      questionsHTML +
      '<div class="quiz-actions">' +
        '<button class="btn btn-sm btn-primary" type="button" data-quiz-submit>' + (submitted ? "Retake quiz" : "Check answers") + '</button>' +
        '<span class="quiz-result" data-quiz-result>' + scoreText + '</span>' +
      '</div>';

    if (!submitted) {
      wrap.addEventListener("change", function (ev) {
        if (ev.target && ev.target.matches('input[type="radio"]')) {
          var q = ev.target.closest(".quiz-q");
          q.querySelectorAll(".quiz-opt").forEach(function (o) { o.classList.remove("selected"); });
          ev.target.closest(".quiz-opt").classList.add("selected");
        }
      });
    }

    wrap.querySelector("[data-quiz-submit]").addEventListener("click", function () {
      if (submitted) {
        delete state.quiz[lesson.id];
        saveState();
        var y = window.scrollY;
        render();
        window.scrollTo(0, y);
        return;
      }
      var answers = [];
      var allAnswered = true;
      lesson.quiz.forEach(function (q, qi) {
        var chosen = wrap.querySelector('input[name="quiz-' + lesson.id + '-' + qi + '"]:checked');
        if (!chosen) { allAnswered = false; return; }
        answers[qi] = Number(chosen.value);
      });
      if (!allAnswered) { showToast("Answer every question first."); return; }
      var score = 0;
      lesson.quiz.forEach(function (q, qi) {
        if (answers[qi] === q.answer) score += 1;
        var qEl = wrap.querySelector('[data-q="' + qi + '"]');
        qEl.querySelectorAll(".quiz-opt").forEach(function (label) {
          var oi = Number(label.dataset.opt);
          label.querySelector("input").disabled = true;
          label.classList.remove("selected");
          if (oi === q.answer) label.classList.add("correct");
          if (oi === answers[qi] && oi !== q.answer) label.classList.add("wrong");
        });
        qEl.querySelector("[data-explain]").classList.add("show");
      });
      state.quiz[lesson.id] = { submitted: true, selections: answers, score: score };
      saveState();
      wrap.querySelector("[data-quiz-result]").innerHTML = 'Score: <strong>' + score + ' / ' + lesson.quiz.length + '</strong> correct. Read the explanations.';
      wrap.querySelector("[data-quiz-submit]").textContent = "Retake quiz";
      showToast(score === lesson.quiz.length ? "Perfect score." : "Review the explanations, then retake if needed.");
    });
    return wrap;
  }

  function refreshLessonCompletion(lessonId) {
    var done = isDone(lessonId);
    var badge = document.querySelector("[data-complete-badge]");
    if (badge) {
      badge.className = "badge " + (done ? "done" : "");
      badge.textContent = done ? "✓ Completed" : "○ In progress";
    }
    var btn = document.querySelector("[data-complete-btn]");
    if (btn) {
      btn.textContent = done ? "Mark as not complete" : "Mark lesson complete";
      btn.classList.toggle("btn-primary", !done);
      btn.classList.toggle("btn-secondary", done);
    }
    renderSidebar(lessonId);
  }

  function renderLesson(lesson, view) {
    var week = weekFor(lesson.week);
    var idx = indexOfLesson(lesson.id);
    var prev = idx > 0 ? lessons[idx - 1] : null;
    var next = idx < lessons.length - 1 ? lessons[idx + 1] : null;
    var done = isDone(lesson.id);
    var kicker = "Week " + lesson.week + " · Day " + lesson.day + " · " + lesson.duration;

    view.innerHTML =
      '<div class="view-enter">' +
        '<div class="breadcrumb"><a href="#overview">Overview</a><span>/</span><span>Week ' + lesson.week + ' · ' + esc(week.title) + '</span><span>/</span><span>Day ' + lesson.day + '</span></div>' +
        '<header class="lesson-header">' +
          '<div class="lesson-badge-row">' +
            '<span class="badge accent">' + esc(kicker) + '</span>' +
            '<span class="badge ' + (done ? "done" : "") + '" data-complete-badge>' + (done ? "✓ Completed" : "○ In progress") + '</span>' +
            '<span class="badge">' + esc(lesson.kicker) + '</span>' +
          '</div>' +
          '<h1>' + esc(lesson.title) + '</h1>' +
          '<p class="lesson-summary">' + esc(lesson.summary) + '</p>' +
          '<ul class="objectives">' + lesson.objectives.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + '</ul>' +
        '</header>' +
        '<div data-lesson-body></div>' +
        '<div data-quiz-mount></div>' +
        '<section class="notes-card">' +
          '<label for="notes-' + lesson.id + '">Your lab notes <span>saved locally</span></label>' +
          '<textarea id="notes-' + lesson.id + '" placeholder="What did you run? What failed? What will you change next?"></textarea>' +
        '</section>' +
        '<section class="lesson-sources">' +
          '<h4>Sources for this lesson</h4>' +
          '<ul>' + lesson.sources.map(function (s) {
            var domain = s.url.replace(/^https?:\/\//, "").split("/")[0];
            return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">' + esc(s.label) + ' <span class="src-domain">' + esc(domain) + ' ↗</span></a></li>';
          }).join("") + '</ul>' +
        '</section>' +
        '<div class="lesson-footer">' +
          '<div class="lesson-footer-left">' +
            (prev ? '<a class="btn btn-secondary btn-sm" href="#lesson/' + prev.id + '">← Previous</a>' : '<a class="btn btn-secondary btn-sm" href="#overview">← Overview</a>') +
          '</div>' +
          '<div class="lesson-footer-left">' +
            '<button class="btn btn-sm ' + (done ? "btn-secondary" : "btn-primary") + '" type="button" data-complete-btn>' + (done ? "Mark as not complete" : "Mark lesson complete") + '</button>' +
            (next ? '<a class="btn btn-primary btn-sm" href="#lesson/' + next.id + '">Next lesson →</a>' : '<a class="btn btn-primary btn-sm" href="#overview">Finish · Overview →</a>') +
          '</div>' +
        '</div>' +
      '</div>';

    var body = view.querySelector("[data-lesson-body]");
    var bodyInner = document.createElement("div");
    bodyInner.className = "lesson-body";
    lesson.sections.forEach(function (block) {
      bodyInner.appendChild(renderBlock(block, lesson));
    });
    body.appendChild(bodyInner);

    var quizMount = view.querySelector("[data-quiz-mount]");
    quizMount.appendChild(renderQuiz(lesson));

    var notes = view.querySelector("#notes-" + lesson.id);
    notes.value = state.notes[lesson.id] || "";
    var noteTimer = null;
    notes.addEventListener("input", function () {
      state.notes[lesson.id] = notes.value;
      clearTimeout(noteTimer);
      noteTimer = setTimeout(saveState, 350);
    });

    view.querySelector("[data-complete-btn]").addEventListener("click", function () {
      if (isDone(lesson.id)) {
        state.completed = state.completed.filter(function (id) { return id !== lesson.id; });
        showToast("Lesson marked as not complete.");
      } else {
        state.completed.push(lesson.id);
        showToast("Lesson complete. Keep the evidence.");
      }
      saveState();
      refreshLessonCompletion(lesson.id);
    });

    renderSidebar(lesson.id);
  }

  /* ---------- Playground ---------- */
  function renderPlayground(view) {
    view.innerHTML =
      '<div class="view-enter">' +
        '<div class="page-head">' +
          '<span class="eyebrow">Agent Blueprint Lab</span>' +
          '<h1>Turn a rough idea into a defensible agent brief.</h1>' +
          '<p>Configure the audience, tools, irreversible action, and deployment target. The planner generates a capstone brief with a graph sketch, safety checklist, evaluation plan, and starter layout. Everything stays in your browser and is editable.</p>' +
        '</div>' +
        '<div data-playground-widget></div>' +
        '<div class="quick-cards">' +
          '<div class="quick-card"><h4>1 · Lead with the boundary</h4><p>If an action cannot be undone, it must be behind a human confirmation or a deterministic policy. Write that down before the prompt.</p></div>' +
          '<div class="quick-card"><h4>2 · Name the evidence</h4><p>Every claim of quality needs an artifact: a trace, an eval score, a unit test, or a threat-model note.</p></div>' +
          '<div class="quick-card"><h4>3 · Keep models on judgment</h4><p>Use the model for classification, extraction, and drafting. Put order, policy, and permissions in code.</p></div>' +
        '</div>' +
      '</div>';
    var mount = view.querySelector("[data-playground-widget]");
    if (window.ADK_WIDGETS && window.ADK_WIDGETS["capstone-planner"]) {
      window.ADK_WIDGETS["capstone-planner"](mount, {
        title: "Capstone blueprint",
        desc: "Fill the fields, then copy the generated Markdown brief.",
        tag: "Builder"
      }, { lessonId: "playground" });
    }
  }

  /* ---------- Sources ---------- */
  function renderSources(view) {
    var groups = [];
    var seen = {};
    COURSE.sources.forEach(function (s, i) {
      if (!seen[s.group]) { seen[s.group] = []; groups.push(s.group); }
      seen[s.group].push({ s: s, n: i + 1 });
    });
    var body = groups.map(function (g) {
      return '<div class="source-group-title">' + esc(g) + '</div>' +
        '<div class="source-list">' + seen[g].map(function (entry) {
          var url = entry.s.url;
          return '<a class="source-item" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="src-index">' + String(entry.n).padStart(2, "0") + '</span>' +
            '<span class="src-text"><span class="src-title">' + esc(entry.s.title) + '</span><span class="src-url">' + esc(url) + '</span></span>' +
          '</a>';
        }).join("") + '</div>';
    }).join("");

    view.innerHTML =
      '<div class="view-enter">' +
        '<div class="page-head">' +
          '<span class="eyebrow">Research library</span>' +
          '<h1>Sources, snapshot, and what changed.</h1>' +
          '<p>Primary sources were fetched on <strong>2026-12-31</strong>. The guide targets ADK 2.x with <code>google-adk 2.17.1</code> observed on PyPI. Official docs and Google engineering posts take precedence over tutorials and model memory.</p>' +
        '</div>' +
        '<div class="note-banner"><span class="nb-icon">i</span><p><strong>How to read the course citations.</strong> Each lesson ends with the exact official pages it relies on. The full annotated research brief lives in <code>research/ADK_RESEARCH.md</code>, including API changes, evaluation criteria, deployment persistence defaults, and security guidance.</p></div>' +
        '<div class="section-head"><div><div class="section-kicker">' + COURSE.sources.length + ' primary references</div><h2>Reference shelf</h2></div></div>' +
        body +
      '</div>';
  }

  /* ---------- Routing ---------- */
  function parseHash() {
    var raw = (window.location.hash || "#overview").replace(/^#/, "");
    if (raw.indexOf("lesson/") === 0) return { name: "lesson", id: raw.slice(7) };
    if (raw === "playground" || raw === "sources" || raw === "overview") return { name: raw };
    return { name: "overview" };
  }

  function setActiveTop(name) {
    document.querySelectorAll("[data-route]").forEach(function (btn) {
      btn.classList.toggle("active", btn.dataset.route === name);
    });
  }

  function closeSidebar() {
    var sidebar = document.getElementById("sidebar");
    var scrim = document.getElementById("sidebar-scrim");
    var toggle = document.getElementById("menu-toggle");
    if (!sidebar) return;
    sidebar.classList.remove("open");
    if (scrim) scrim.hidden = true;
    if (toggle) toggle.setAttribute("aria-expanded", "false");
  }

  function openSidebar() {
    var sidebar = document.getElementById("sidebar");
    var scrim = document.getElementById("sidebar-scrim");
    var toggle = document.getElementById("menu-toggle");
    if (!sidebar) return;
    sidebar.classList.add("open");
    if (scrim) scrim.hidden = false;
    if (toggle) toggle.setAttribute("aria-expanded", "true");
  }

  function render() {
    var route = parseHash();
    var view = document.getElementById("view");
    if (!view) return;
    closeSidebar();
    window.scrollTo(0, 0);

    if (route.name === "lesson") {
      var lesson = lessonById[route.id];
      if (!lesson) {
        window.location.hash = "#overview";
        return;
      }
      setActiveTop("");
      document.getElementById("topbar-kicker").textContent = "Week " + lesson.week + " · Day " + lesson.day + " · " + lesson.kicker;
      renderLesson(lesson, view);
    } else if (route.name === "playground") {
      setActiveTop("playground");
      document.getElementById("topbar-kicker").textContent = "Agent Blueprint Lab";
      renderSidebar(null);
      renderPlayground(view);
    } else if (route.name === "sources") {
      setActiveTop("sources");
      document.getElementById("topbar-kicker").textContent = "Research library";
      renderSidebar(null);
      renderSources(view);
    } else {
      setActiveTop("overview");
      document.getElementById("topbar-kicker").textContent = "ADK 2.x · Python track · 2026 snapshot";
      renderSidebar(null);
      renderOverview(view);
    }

    view.classList.remove("view-enter");
    void view.offsetWidth;
    view.classList.add("view-enter");
  }

  /* ---------- Global events ---------- */
  document.addEventListener("click", function (ev) {
    var copyBtn = ev.target.closest(".copy-btn");
    if (copyBtn) {
      var block = copyBtn.closest(".code-block");
      var code = block ? block.querySelector("pre") : null;
      if (!code) return;
      var text = code.innerText;
      var done = function () {
        copyBtn.textContent = "Copied";
        showToast("Copied to clipboard.");
        setTimeout(function () { copyBtn.textContent = "Copy"; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(function () {
          fallbackCopy(text); done();
        });
      } else {
        fallbackCopy(text); done();
      }
      return;
    }

    var routeBtn = ev.target.closest("[data-route]");
    if (routeBtn) {
      window.location.hash = "#" + routeBtn.dataset.route;
      return;
    }

    var navLink = ev.target.closest("[data-nav-lesson]");
    if (navLink) closeSidebar();

    var topLink = ev.target.closest("[data-route-link]");
    if (topLink) closeSidebar();
  });

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    document.body.removeChild(ta);
  }

  document.getElementById("menu-toggle").addEventListener("click", function () {
    var sidebar = document.getElementById("sidebar");
    if (sidebar.classList.contains("open")) closeSidebar(); else openSidebar();
  });
  document.getElementById("sidebar-close").addEventListener("click", closeSidebar);
  document.getElementById("sidebar-scrim").addEventListener("click", closeSidebar);
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") closeSidebar();
  });

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
    var btn = document.getElementById("theme-toggle");
    if (btn) btn.title = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  }
  var savedTheme = "dark";
  try { savedTheme = localStorage.getItem(THEME_KEY) || "dark"; } catch (e) { savedTheme = "dark"; }
  applyTheme(savedTheme);
  document.getElementById("theme-toggle").addEventListener("click", function () {
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });

  document.getElementById("reset-progress").addEventListener("click", function () {
    var ok = window.confirm("Reset lesson progress, quiz results, notes, and checklist state in this browser?");
    if (!ok) return;
    state = defaultState();
    saveState();
    try {
      var keys = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf("adk-fg-checklist:") === 0) keys.push(k);
      }
      keys.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { /* ignore */ }
    showToast("Local course state reset.");
    render();
  });

  window.addEventListener("hashchange", render);
  render();
})();
