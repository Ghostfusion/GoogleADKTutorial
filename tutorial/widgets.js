/* Interactive widgets. Every widget renders into a container supplied by app.js. */
(function () {
  "use strict";

  function esc(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function copyBlock(title, lang, code) {
    return (
      '<div class="code-block">' +
        '<div class="code-head">' +
          '<div class="code-title"><span class="code-dots"><i></i><i></i><i></i></span>' +
            '<span class="code-lang">' + esc(lang) + '</span><span>' + esc(title) + '</span></div>' +
          '<button class="copy-btn" type="button">Copy</button>' +
        '</div>' +
        '<pre><code>' + esc(code) + '</code></pre>' +
      '</div>'
    );
  }

  function shell(config, inner) {
    return (
      '<div class="widget">' +
        '<div class="widget-head">' +
          '<div class="widget-title"><span class="wi" aria-hidden="true">' + esc(config.icon || "◆") + '</span>' + esc(config.title || "Interactive") + '</div>' +
          '<span class="widget-tag">' + esc(config.tag || "Interact") + '</span>' +
        '</div>' +
        (config.desc ? '<p class="widget-desc">' + config.desc + '</p>' : '') +
        inner +
      '</div>'
    );
  }

  function toast(msg) {
    if (typeof window.showToast === "function") window.showToast(msg);
  }

  /* Generic: pick the right option for each scenario */
  function mountChoiceTable(root, config) {
    var options = config.options;
    root.innerHTML = shell(config,
      '<div class="choice-grid" data-choice-grid></div>' +
      '<div class="feedback-box" data-feedback></div>' +
      '<div class="widget-foot"><span data-progress>0 / ' + config.items.length + ' resolved</span><span>Try each option; feedback appears below.</span></div>'
    );
    var grid = root.querySelector("[data-choice-grid]");
    var feedback = root.querySelector("[data-feedback]");
    var progress = root.querySelector("[data-progress]");
    var solved = 0;

    config.items.forEach(function (item, idx) {
      var row = document.createElement("div");
      row.className = "choice-item";
      row.dataset.idx = idx;
      var opts = "";
      options.forEach(function (opt, oi) {
        opts += '<button class="choice-btn" type="button" data-idx="' + idx + '" data-opt="' + oi + '">' + esc(opt) + '</button>';
      });
      row.innerHTML = '<div class="choice-prompt"><span class="cp-num">' + (idx + 1) + '</span><span>' + esc(item.prompt) + '</span></div><div class="choice-options">' + opts + '</div>';
      grid.appendChild(row);
    });

    grid.addEventListener("click", function (ev) {
      var btn = ev.target.closest("button.choice-btn");
      if (!btn) return;
      var idx = Number(btn.dataset.idx);
      var opt = Number(btn.dataset.opt);
      var item = config.items[idx];
      var row = btn.parentElement;
      if (row.dataset.solved === "1") return;
      if (opt === item.answer) {
        row.querySelectorAll("button").forEach(function (b) { b.disabled = true; b.style.opacity = "0.45"; });
        btn.classList.add("correct");
        btn.style.opacity = "1";
        row.classList.add("resolved");
        row.dataset.solved = "1";
        solved += 1;
        feedback.className = "feedback-box show good";
        feedback.innerHTML = "<strong>Correct.</strong> " + item.explain;
      } else {
        btn.classList.add("wrong");
        feedback.className = "feedback-box show bad";
        feedback.innerHTML = "<strong>Not quite.</strong> " + (item.hint || "Re-read the trade-off and try again.");
      }
      progress.textContent = solved + " / " + config.items.length + " resolved";
      if (solved === config.items.length) {
        progress.innerHTML = '<span class="good">All resolved. Nice.</span>';
      }
    });
  }

  /* Generic: assign scopes/options to keys */
  function mountSorter(root, config) {
    root.innerHTML = shell(config,
      '<div data-sorter></div>' +
      '<div class="feedback-box" data-feedback></div>' +
      '<div class="widget-foot"><span data-progress>0 / ' + config.items.length + ' resolved</span><span>Pick the narrowest correct option.</span></div>'
    );
    var list = root.querySelector("[data-sorter]");
    var feedback = root.querySelector("[data-feedback]");
    var progress = root.querySelector("[data-progress]");
    var solved = 0;

    config.items.forEach(function (item, idx) {
      var row = document.createElement("div");
      row.className = "sorter-row";
      row.dataset.idx = idx;
      var btns = "";
      config.options.forEach(function (opt, oi) {
        btns += '<button type="button" data-opt="' + oi + '">' + esc(opt) + '</button>';
      });
      row.innerHTML = '<code>' + esc(item.key) + '</code><div class="sorter-btns">' + btns + '</div>';
      list.appendChild(row);
    });

    list.addEventListener("click", function (ev) {
      var btn = ev.target.closest(".sorter-btns button");
      if (!btn) return;
      var row = btn.closest(".sorter-row");
      var idx = Number(row.dataset.idx);
      var opt = Number(btn.dataset.opt);
      var item = config.items[idx];
      if (row.classList.contains("resolved")) return;
      if (opt === item.answer) {
        row.classList.add("resolved");
        row.querySelectorAll(".sorter-btns button").forEach(function (b) {
          b.disabled = true;
          b.style.opacity = "0.35";
        });
        btn.classList.add("correct");
        btn.style.opacity = "1";
        solved += 1;
        feedback.className = "feedback-box show good";
        feedback.innerHTML = "<strong>Correct.</strong> " + item.explain;
      } else {
        btn.classList.add("wrong");
        feedback.className = "feedback-box show bad";
        feedback.innerHTML = "<strong>Not that one.</strong> " + item.explain;
      }
      progress.textContent = solved + " / " + config.items.length + " resolved";
      if (solved === config.items.length) progress.innerHTML = '<span class="good">All resolved.</span>';
    });
  }

  /* 1. Agent vs Workflow sorter */
  function sortAgentWorkflow(root, config) {
    mountChoiceTable(root, {
      title: config.title,
      desc: config.desc,
      tag: config.tag,
      icon: "⌁",
      options: ["LLM agent", "Workflow"],
      items: [
        { prompt: "Interpret a messy student email and summarize the underlying request.", answer: 0, explain: "Unstructured language -> model judgment.", hint: "Does it require interpreting natural language?" },
        { prompt: "Always send any request over $500 to a human before payment.", answer: 1, explain: "A non-negotiable ordering and threshold is a graph edge, not a prompt suggestion.", hint: "Must this happen every time, with no exceptions?" },
        { prompt: "After a refund succeeds, write the confirmation to the CRM.", answer: 1, explain: "A known postcondition after a known action is deterministic orchestration.", hint: "Is the order fixed?" },
        { prompt: "Draft a warm reply that explains a policy exception to a frustrated customer.", answer: 0, explain: "Tone and synthesis are language tasks; the policy decision itself can stay deterministic.", hint: "Is the hard part generating language?" }
      ]
    });
  }

  /* 2. Terminal simulator */
  function terminalSim(root, config) {
    root.innerHTML = shell(Object.assign({ icon: ">_", tag: "Simulator" }, config),
      '<div class="term-shell">' +
        '<div class="term-head"><span>adk-field-guide — simulated terminal</span><span>local</span></div>' +
        '<div class="term-body" data-term-body><span class="t-muted">Type a command or tap a suggestion below. This simulator does not run a real shell.</span></div>' +
        '<div class="term-input-row"><span class="term-prompt">$</span><input class="term-input" data-term-input type="text" autocomplete="off" spellcheck="false" aria-label="Simulated terminal command" placeholder="try: adk web"></div>' +
      '</div>' +
      '<div class="term-suggestions">' +
        ['pip install google-adk', 'adk create campus_concierge', 'adk run campus_concierge', 'adk web --port 8000', 'adk deploy cloud_run --help'].map(function (c) { return '<button class="term-chip" type="button" data-cmd="' + c + '">' + c + '</button>'; }).join('') +
      '</div>'
    );
    var body = root.querySelector("[data-term-body]");
    var input = root.querySelector("[data-term-input]");

    function line(html) {
      var div = document.createElement("div");
      div.innerHTML = html;
      body.appendChild(div);
      body.scrollTop = body.scrollHeight;
    }

    function respond(cmd) {
      var c = cmd.trim();
      if (!c) return;
      if (c === "clear") { body.innerHTML = ""; return; }
      line('<span class="t-prompt">$ </span>' + esc(c));
      var out;
      if (c.indexOf("pip install") === 0) {
        out = '<span class="t-muted">Collecting google-adk ...</span>\n<span class="t-ok">Successfully installed google-adk</span>\n<span class="t-muted">Tip: do this inside a virtual environment.</span>';
      } else if (c.indexOf("adk create") === 0) {
        out = '<span class="t-ok">Created campus_concierge/</span>\n  agent.py\n  __init__.py\n  .env\n<span class="t-muted">Next: add your API key to .env, then run `adk web`.</span>';
      } else if (c.indexOf("adk run") === 0) {
        out = 'Running agent campus_concierge, type exit to exit.\n<span class="t-prompt">[user]:</span> I like robotics. What should I take?\n<span class="t-ok">[campus_concierge]:</span> I found three options...\n<span class="t-muted">(one-shot form: adk run campus_concierge "your prompt")</span>';
      } else if (c.indexOf("adk web") === 0) {
        out = '<span class="t-ok">ADK web UI running at http://localhost:8000</span>\n<span class="t-muted">Development only. Use Trace and Events to inspect tool calls.</span>\n<span class="t-muted">Press Ctrl+C to stop.</span>';
      } else if (c.indexOf("adk deploy cloud_run") === 0) {
        out = 'Usage: adk deploy cloud_run --project=PROJECT --region=REGION [options] AGENT_PATH\n<span class="t-muted">--session_service_uri and --artifact_service_uri persist state. Without them, storage is in-memory.</span>\n<span class="t-muted">--with_ui is optional and not for production customers.</span>';
      } else if (c === "help") {
        out = 'Try: adk create, adk run, adk web, adk deploy cloud_run, pip install google-adk, clear';
      } else {
        out = '<span class="t-err">command not found in this simulator:</span> ' + esc(c) + '\n<span class="t-muted">Try one of the suggested commands below.</span>';
      }
      line('<span style="white-space:pre-wrap">' + out + '</span>');
    }

    input.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { respond(input.value); input.value = ""; }
    });
    root.querySelectorAll("[data-cmd]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        input.value = chip.dataset.cmd;
        respond(input.value);
        input.value = "";
        input.focus();
      });
    });
  }

  /* 3. State scope sorter */
  function stateSorter(root, config) {
    mountSorter(root, {
      title: config.title, desc: config.desc, tag: config.tag, icon: "▤",
      options: ["session", "user:", "app:", "temp:"],
      items: [
        { key: "last_interest", answer: 0, explain: "A fact for this conversation only: plain session state." },
        { key: "user:preferred_campus", answer: 1, explain: "A preference that should follow this user across conversations: user prefix." },
        { key: "app:catalog_version", answer: 2, explain: "A value shared by every user and session in the app: app prefix." },
        { key: "temp:search_rows", answer: 3, explain: "Intermediate data for one invocation: temp prefix, discarded after the turn." }
      ]
    });
  }

  /* 4. Checklist with persistence */
  function checklist(root, config, ctx) {
    root.innerHTML = shell(Object.assign({ icon: "✓" }, config), '<div class="check-list" data-check-list></div><div class="widget-foot"><span data-check-progress>0 / ' + config.items.length + '</span><span>Saved locally</span></div>');
    var list = root.querySelector("[data-check-list]");
    var progress = root.querySelector("[data-check-progress]");
    var storageKey = "adk-fg-checklist:" + ((ctx && ctx.lessonId) || "global") + ":" + config.title;
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(storageKey) || "{}"); } catch (e) { saved = {}; }

    function refresh() {
      var checked = list.querySelectorAll("input:checked").length;
      progress.textContent = checked + " / " + config.items.length + " done";
      if (checked === config.items.length) progress.innerHTML = '<span class="good">Complete.</span>';
    }

    config.items.forEach(function (text, i) {
      var label = document.createElement("label");
      label.className = "check-row" + (saved[i] ? " checked" : "");
      label.innerHTML = '<input type="checkbox" data-i="' + i + '"' + (saved[i] ? " checked" : "") + '><span>' + text + '</span>';
      label.addEventListener("change", function () {
        var box = label.querySelector("input");
        saved[i] = box.checked;
        label.classList.toggle("checked", box.checked);
        try { localStorage.setItem(storageKey, JSON.stringify(saved)); } catch (e) { /* private mode */ }
        refresh();
      });
      list.appendChild(label);
    });
    refresh();
  }

  /* 5. Schema builder */
  function schemaBuilder(root, config) {
    root.innerHTML = shell(Object.assign({ icon: "{}" }, config),
      '<div class="toggle-row" data-schema-toggles>' +
        '<label class="toggle-chip"><input type="checkbox" value="route" checked>route</label>' +
        '<label class="toggle-chip"><input type="checkbox" value="reason" checked>reason</label>' +
        '<label class="toggle-chip"><input type="checkbox" value="student_goal" checked>student_goal</label>' +
        '<label class="toggle-chip"><input type="checkbox" value="confidence">confidence</label>' +
        '<label class="toggle-chip"><input type="checkbox" value="needs_human">needs_human</label>' +
        '<label class="toggle-chip"><input type="checkbox" value="matched_course_ids">matched_course_ids</label>' +
      '</div>' +
      '<div data-schema-output></div>'
    );
    var output = root.querySelector("[data-schema-output]");

    function build() {
      var selected = Array.prototype.map.call(root.querySelectorAll("[data-schema-toggles] input:checked"), function (i) { return i.value; });
      var lines = [
        "from typing import Literal",
        "from pydantic import BaseModel, Field",
        "",
        "class Triage(BaseModel):",
        '    """Typed routing decision for Campus Concierge."""'
      ];
      var map = {
        route: '    route: Literal["courses", "rooms", "unknown"] = Field(description="Which specialist should handle the request.")',
        reason: '    reason: str = Field(description="One concise sentence explaining the route.")',
        student_goal: '    student_goal: str = Field(description="The request restated cleanly.")',
        confidence: '    confidence: float = Field(ge=0.0, le=1.0, description="Confidence in the route.")',
        needs_human: '    needs_human: bool = Field(description="True when a human should confirm.")',
        matched_course_ids: '    matched_course_ids: list[str] = Field(default_factory=list, description="IDs returned by a course tool, never invented.")'
      };
      if (selected.length === 0) {
        lines.push("    pass  # select at least one field");
      } else {
        selected.forEach(function (k) { if (map[k]) lines.push(map[k]); });
      }
      lines.push("");
      lines.push("triage_agent = Agent(");
      lines.push('    name="triage_agent",');
      lines.push('    model="gemini-flash-latest",');
      lines.push('    mode="single_turn",');
      lines.push('    instruction="Classify the student request.",');
      lines.push("    output_schema=Triage,");
      lines.push(")");
      output.innerHTML = copyBlock("generated_schema.py", "python", lines.join("\n"));
    }
    root.querySelector("[data-schema-toggles]").addEventListener("change", build);
    build();
  }

  /* 6. Delegation mode picker */
  function delegationSorter(root, config) {
    mountChoiceTable(root, {
      title: config.title, desc: config.desc, tag: config.tag, icon: "⇄",
      options: ["chat", "task", "single_turn"],
      items: [
        { prompt: "A tutoring specialist the student should be able to chat with for several turns.", answer: 0, explain: "chat mode supports full user interaction; control returns to the parent manually.", hint: "Should the user keep talking to this specialist?" },
        { prompt: "A room-booking specialist that may ask one clarifying question, then returns to the coordinator.", answer: 1, explain: "task mode allows clarification and returns automatically when finished.", hint: "May it ask the user something, but not become the main conversation?" },
        { prompt: "A classifier that reads the current node's input and returns a route with no user interaction.", answer: 2, explain: "single_turn is autonomous, returns automatically, and can run in parallel.", hint: "Does it need to talk to the user at all?" },
        { prompt: "A policy checker that must never ask the user and should return only structured data.", answer: 2, explain: "single_turn plus an output_schema keeps the specialist bounded and non-interactive.", hint: "No conversation; just one input and one validated output." }
      ]
    });
  }

  /* 7. Graph builder: wire three edge choices */
  function graphBuilderV2(root, config) {
    root.innerHTML = shell(Object.assign({ icon: "◇" }, config),
      '<div class="sorter-row" data-edge="0"><code>START → ?</code><div class="sorter-btns"><button data-opt="0">triage_agent</button><button data-opt="1">courses_agent</button><button data-opt="2">create_ticket</button></div></div>' +
      '<div class="sorter-row" data-edge="1"><code>triage_agent → ?</code><div class="sorter-btns"><button data-opt="0">router (function)</button><button data-opt="1">rooms_agent</button><button data-opt="2">human approval</button></div></div>' +
      '<div class="sorter-row" data-edge="2"><code>router → ?</code><div class="sorter-btns"><button data-opt="0">route map: courses / rooms / unknown</button><button data-opt="1">router again</button><button data-opt="2">create_ticket</button></div></div>' +
      '<div class="feedback-box" data-feedback></div>' +
      '<div class="widget-foot"><span data-progress>0 / 3 edges wired</span><span>The graph validates order before any model is called.</span></div>'
    );
    var answers = [0, 0, 0];
    var solved = 0;
    var feedback = root.querySelector("[data-feedback]");
    var progress = root.querySelector("[data-progress]");
    root.querySelectorAll("[data-edge]").forEach(function (row) {
      row.addEventListener("click", function (ev) {
        var btn = ev.target.closest("button");
        if (!btn || row.classList.contains("resolved")) return;
        var idx = Number(row.dataset.edge);
        var opt = Number(btn.dataset.opt);
        if (opt === answers[idx]) {
          row.classList.add("resolved");
          row.querySelectorAll("button").forEach(function (b) { b.disabled = true; b.style.opacity = "0.35"; });
          btn.classList.add("correct"); btn.style.opacity = "1";
          solved += 1;
          feedback.className = "feedback-box show good";
          feedback.innerHTML = "<strong>Edge wired.</strong> " + (idx === 0 ? "Triage must produce a typed decision before anything else." : idx === 1 ? "A deterministic router decides from the typed output; the LLM does not choose the branch." : "The route map sends each explicit route value to a known node.");
        } else {
          btn.classList.add("wrong");
          feedback.className = "feedback-box show bad";
          feedback.innerHTML = "<strong>That edge breaks the contract.</strong> Try again: who owns this decision?";
        }
        progress.textContent = solved + " / 3 edges wired";
        if (solved === 3) progress.innerHTML = '<span class="good">Graph valid.</span>';
      });
    });
  }

  /* 8. Trace detective */
  function traceDetective(root, config) {
    var steps = [
      { kind: "user", name: "User message", detail: "“I'm a grad student. Can I take ROB501?”", bad: false, note: "Valid request. No problem here." },
      { kind: "llm", name: "triage_agent", detail: "Returns Triage(route='courses', subject='ROB501').", bad: false, note: "The classification is reasonable: this is a course question." },
      { kind: "fn", name: "router", detail: "Emits Event(route='courses').", bad: false, note: "Deterministic routing matches the triage output. Correct." },
      { kind: "fn", name: "lookup_courses", detail: "Calls search_courses(interest='robotics') — the hard-coded default — and ignores subject='ROB501'. Returns intro courses.", bad: true, note: "This is the first incorrect step. The node ignores its typed input and searches the wrong concept, so every later step is working from bad data." },
      { kind: "llm", name: "courses_agent", detail: "Recommends CS101 and ROB110 from the supplied rows.", bad: false, note: "This is a downstream symptom. It faithfully used the rows it was given. Fixing this prompt would not fix the bug." }
    ];
    var html = '<div class="trace-list">';
    steps.forEach(function (s, i) {
      html += '<div class="trace-step" data-step="' + i + '">' +
        '<button class="trace-step-head" type="button"><span class="trace-step-num">' + (i + 1) + '</span><span class="trace-step-name">' + esc(s.name) + '</span><span class="trace-step-kind">' + esc(s.kind) + '</span></button>' +
        '<div class="trace-step-body"><p style="margin:0 0 6px">' + esc(s.detail) + '</p><button class="btn btn-sm btn-secondary" type="button" data-guess="' + i + '">First bad step?</button><p style="margin:7px 0 0" data-verdict></p></div>' +
      '</div>';
    });
    html += '</div><div class="feedback-box" data-feedback></div><div class="widget-foot"><span data-progress>0 guesses</span><span>Expand a step, then flag the first genuinely incorrect one.</span></div>';
    root.innerHTML = shell(Object.assign({ icon: "⌕" }, config), html);
    var feedback = root.querySelector("[data-feedback]");
    root.querySelectorAll(".trace-step-head").forEach(function (btn) {
      btn.addEventListener("click", function () { btn.closest(".trace-step").classList.toggle("open"); });
    });
    root.querySelectorAll("[data-guess]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = Number(btn.dataset.guess);
        var step = steps[i];
        var card = btn.closest(".trace-step");
        var verdict = card.querySelector("[data-verdict]");
        if (step.bad) {
          card.classList.add("bad");
          verdict.innerHTML = '<span class="good">Correct.</span> ' + esc(step.note);
          feedback.className = "feedback-box show good";
          feedback.innerHTML = "<strong>Root cause found at step 4.</strong> " + esc(step.note) + " Add an eval case that asserts the tool receives the subject from triage.";
          root.querySelector("[data-progress]").innerHTML = '<span class="good">Solved</span>';
        } else {
          verdict.innerHTML = '<span class="bad">Not the first cause.</span> ' + esc(step.note);
          feedback.className = "feedback-box show bad";
          feedback.innerHTML = "<strong>Keep walking forward.</strong> " + esc(step.note);
        }
      });
    });
  }

  /* 9. Callback picker */
  function callbackPicker(root, config) {
    mountChoiceTable(root, {
      title: config.title, desc: config.desc, tag: config.tag, icon: "↯",
      options: ["before_agent", "after_agent", "before_model", "after_model", "before_tool", "after_tool", "plugin"],
      items: [
        { prompt: "Block a request that contains raw financial identifiers before any model call.", answer: 2, explain: "before_model_callback receives the LlmRequest and can return an LlmResponse to skip the call.", hint: "Which checkpoint is just before the LLM sees the input?" },
        { prompt: "Replace a model's draft with a sanitized version before it reaches the user.", answer: 3, explain: "after_model_callback can return a replacement LlmResponse.", hint: "Which hook receives the model's response?" },
        { prompt: "Refuse a tool call whose arguments target an unauthorized table.", answer: 4, explain: "before_tool_callback sees the tool and args. Returning a dict skips execution and becomes the tool result.", hint: "Which checkpoint sees tool arguments before execution?" },
        { prompt: "Apply a redaction policy consistently to every agent in the application.", answer: 6, explain: "A plugin registered on App is global and runs across all agents and tools, before agent-level callbacks.", hint: "You need app-wide coverage, not one agent." }
      ]
    });
  }

  /* 10. Approval simulator */
  function approvalSim(root, config) {
    root.innerHTML = shell(Object.assign({ icon: "!" }, config),
      '<div class="term-shell">' +
        '<div class="term-head"><span>approval trace</span><span>session: demo</span></div>' +
        '<div class="term-body" data-approval-body style="min-height:150px"></div>' +
      '</div>' +
      '<div class="toggle-row" style="margin-top:10px">' +
        '<button class="btn btn-sm btn-primary" type="button" data-approve>Approve</button>' +
        '<button class="btn btn-sm btn-secondary" type="button" data-reject>Reject</button>' +
        '<button class="btn btn-sm btn-ghost" type="button" data-reset>Reset</button>' +
      '</div>'
    );
    var body = root.querySelector("[data-approval-body]");
    var approve = root.querySelector("[data-approve]");
    var reject = root.querySelector("[data-reject]");
    var reset = root.querySelector("[data-reset]");

    function add(html) {
      var div = document.createElement("div");
      div.innerHTML = html;
      body.appendChild(div);
    }
    function start() {
      body.innerHTML = "";
      approve.disabled = false; reject.disabled = false;
      add('<span class="t-muted">user:</span> The lab sink in Room 204 is leaking.');
      add('<span class="t-muted">model:</span> I can create a facilities ticket. This will be submitted for approval.');
      add('<span class="t-prompt">gate:</span> create_ticket(issue="Leaking sink in Room 204", urgency="high") — waiting for a human.');
    }
    function finish(ok) {
      approve.disabled = true; reject.disabled = true;
      if (ok) {
        add('<span class="t-ok">decision: approved</span>');
        add('<span class="t-ok">tool: {"status":"success","ticket_id":"T-1042"}</span>');
        add('<span class="t-muted">model:</span> Ticket T-1042 has been submitted for facilities review.');
      } else {
        add('<span class="t-err">decision: rejected</span>');
        add('<span class="t-muted">tool: not executed</span>');
        add('<span class="t-muted">model:</span> The ticket was not submitted. Let me know if you want to change the details and try again.');
      }
      body.scrollTop = body.scrollHeight;
    }
    approve.addEventListener("click", function () { finish(true); });
    reject.addEventListener("click", function () { finish(false); });
    reset.addEventListener("click", start);
    start();
  }

  /* 11. MCP decision */
  function mcpDecision(root, config) {
    mountChoiceTable(root, {
      title: config.title, desc: config.desc, tag: config.tag, icon: "⇌",
      options: ["direct MCP tools", "sub-agent boundary", "workflow node"],
      items: [
        { prompt: "One read-only parameterized database tool, one model turn, simple output.", answer: 0, explain: "Direct MCP is cheaper and predictable when the tool count and output size are small.", hint: "Low context cost, deterministic tool call." },
        { prompt: "A bug-triage agent needs to explore 20 code-hosting tools over several steps.", answer: 1, explain: "A sub-agent keeps exploratory reasoning and raw output out of the parent's context.", hint: "Many tools and multi-step exploration would bloat the main history." },
        { prompt: "Every refund must check policy, then issue payment, then log the result in order.", answer: 2, explain: "A graph workflow makes order and permitted paths explicit; the model only handles the policy judgment.", hint: "The order is non-negotiable and audited." }
      ]
    });
  }

  /* 12. Context placement */
  function contextSorter(root, config) {
    mountSorter(root, {
      title: config.title, desc: config.desc, tag: config.tag, icon: "▦",
      options: ["session state", "memory", "artifact", "retrieved context"],
      items: [
        { key: "last_interest = 'robotics'", answer: 0, explain: "A task fact for the current conversation belongs in session state." },
        { key: "Student prefers evening labs (next semester)", answer: 1, explain: "A preference that should persist beyond this conversation belongs in user state or Memory." },
        { key: "advising_report_2026-12.pdf", answer: 2, explain: "A generated file belongs in artifacts." },
        { key: "3 policy passages returned by this morning's search", answer: 3, explain: "Per-call evidence belongs in retrieved context passed to the node, not stored forever." }
      ]
    });
  }

  /* 13. Eval builder */
  function evalBuilder(root, config) {
    root.innerHTML = shell(Object.assign({ icon: "▤" }, config),
      '<div class="toggle-row" data-eval-toggles>' +
        '<label class="toggle-chip"><input type="checkbox" checked data-crit="tool_trajectory_avg_score">tool_trajectory_avg_score</label>' +
        '<label class="toggle-chip"><input type="checkbox" checked data-crit="response_match_score">response_match_score</label>' +
        '<label class="toggle-chip"><input type="checkbox" data-crit="rubric_based_final_response_quality_v1">rubric_based_final_response_quality_v1</label>' +
        '<label class="toggle-chip"><input type="checkbox" data-crit="hallucinations_v1">hallucinations_v1</label>' +
      '</div>' +
      '<div class="field-row"><label for="ev-traj">Trajectory threshold</label><output id="ev-traj-out">1.00</output><input id="ev-traj" type="range" min="0" max="1" step="0.05" value="1"></div>' +
      '<div class="field-row"><label for="ev-resp">Response match threshold</label><output id="ev-resp-out">0.80</output><input id="ev-resp" type="range" min="0" max="1" step="0.05" value="0.8"></div>' +
      '<div class="field-row"><label for="ev-rubric">Rubric threshold</label><output id="ev-rubric-out">0.80</output><input id="ev-rubric" type="range" min="0" max="1" step="0.05" value="0.8"></div>' +
      '<div class="field-row"><label for="ev-hall">Hallucination threshold</label><output id="ev-hall-out">0.85</output><input id="ev-hall" type="range" min="0" max="1" step="0.05" value="0.85"></div>' +
      '<div data-eval-output></div>'
    );
    var output = root.querySelector("[data-eval-output]");
    var traj = root.querySelector("#ev-traj");
    var resp = root.querySelector("#ev-resp");
    var rubric = root.querySelector("#ev-rubric");
    var hall = root.querySelector("#ev-hall");

    function syncOutputs() {
      root.querySelector("#ev-traj-out").textContent = Number(traj.value).toFixed(2);
      root.querySelector("#ev-resp-out").textContent = Number(resp.value).toFixed(2);
      root.querySelector("#ev-rubric-out").textContent = Number(rubric.value).toFixed(2);
      root.querySelector("#ev-hall-out").textContent = Number(hall.value).toFixed(2);
    }
    function build() {
      syncOutputs();
      var active = {};
      root.querySelectorAll("[data-crit]").forEach(function (c) { active[c.dataset.crit] = c.checked; });
      var crit = {};
      if (active.tool_trajectory_avg_score) crit.tool_trajectory_avg_score = Number(traj.value);
      if (active.response_match_score) crit.response_match_score = Number(resp.value);
      if (active.rubric_based_final_response_quality_v1) {
        crit.rubric_based_final_response_quality_v1 = {
          threshold: Number(rubric.value),
          judge_model_options: {
            judge_model: "gemini-flash-latest",
            num_samples: 5
          },
          rubrics: [
            {
              rubric_id: "cites_only_tool_ids",
              rubric_content: {
                text_property: "The answer cites only course IDs returned by the search tool."
              }
            },
            {
              rubric_id: "at_most_three",
              rubric_content: {
                text_property: "The answer gives no more than three recommendations."
              }
            },
            {
              rubric_id: "abstains_when_empty",
              rubric_content: {
                text_property: "If no courses match, the answer says so plainly."
              }
            }
          ]
        };
      }
      if (active.hallucinations_v1) {
        crit.hallucinations_v1 = {
          threshold: Number(hall.value),
          judge_model_options: {
            judge_model: "gemini-flash-latest"
          }
        };
      }
      var code = JSON.stringify({ criteria: crit }, null, 2);
      output.innerHTML = copyBlock("test_config.json", "json", code);
    }
    root.querySelector("[data-eval-toggles]").addEventListener("change", build);
    [traj, resp, rubric, hall].forEach(function (s) { s.addEventListener("input", build); });
    build();
  }

  /* 14. Trace explorer */
  function traceExplorer(root, config) {
    var spans = [
      { kind: "user", name: "User message", body: "“Can I take ROB501?”\n\nNo route yet. This is the raw turn input." },
      { kind: "llm", name: "triage_agent", body: "Request: system instruction + user message.\nResponse: Triage(route=\"courses\", subject=\"ROB501\").\n\nObservation: the classifier extracted a course code, not a subject interest." },
      { kind: "fn", name: "router", body: "Input: Triage(route=\"courses\", ...).\nOutput: Event(route=\"courses\").\n\nObservation: deterministic and correct." },
      { kind: "fn", name: "lookup_courses", body: "Input: Triage(subject=\"ROB501\").\nCall: search_courses(interest=\"robotics\").\nOutput: [] (no matching courses).\n\nObservation: first incorrect step. The node ignored the subject field and used a hard-coded default." },
      { kind: "llm", name: "courses_agent", body: "Input: {kind: 'courses', result: {status: 'success', results: []}}.\nResponse: “I couldn't find any courses for you.”\n\nObservation: downstream symptom. The response agent followed its input faithfully." }
    ];
    var html = '<div class="trace-list">';
    spans.forEach(function (s, i) {
      html += '<div class="trace-step' + (i === 3 ? " bad" : "") + '" data-span="' + i + '">' +
        '<button class="trace-step-head" type="button"><span class="trace-step-num">' + (i + 1) + '</span><span class="trace-step-name">' + esc(s.name) + '</span><span class="trace-step-kind">' + esc(s.kind) + '</span></button>' +
        '<div class="trace-step-body"><pre style="margin:0;white-space:pre-wrap;font-family:var(--mono);font-size:11.5px;line-height:1.55;color:var(--muted)">' + esc(s.body) + '</pre></div>' +
      '</div>';
    });
    html += '</div><div class="widget-foot"><span>Click a span to inspect request, response, and observation.</span><span>The red span marks the first bad step.</span></div>';
    root.innerHTML = shell(Object.assign({ icon: "⌕" }, config), html);
    root.querySelectorAll(".trace-step-head").forEach(function (btn) {
      btn.addEventListener("click", function () { btn.closest(".trace-step").classList.toggle("open"); });
    });
  }

  /* 15. Deployment chooser */
  function deploymentChooser(root, config) {
    config.desc = "Answer three constraints; the chooser recommends a starting point and explains the trade-off.";
    root.innerHTML = shell(Object.assign({ icon: "☁" }, config),
      '<div class="form-grid">' +
        '<div class="form-field full"><label for="dep-ops">Who should operate the runtime?</label><select id="dep-ops"><option value="agent_runtime">Google Cloud, fully managed</option><option value="cloud_run">Google Cloud, container-based</option><option value="gke">My Kubernetes team</option><option value="docker">Me, on any host</option></select></div>' +
        '<div class="form-field full"><label for="dep-state">What does conversation state need?</label><select id="dep-state"><option value="persistent">Persist across restarts</option><option value="ephemeral">Ephemeral is fine</option></select></div>' +
        '<div class="form-field full"><label for="dep-custom">Do you need custom networking, open models, or Kubernetes controls?</label><select id="dep-custom"><option value="no">No</option><option value="yes">Yes</option></select></div>' +
      '</div>' +
      '<div class="output-box"><div class="out-title">Recommendation</div><pre data-dep-output></pre></div>'
    );
    var ops = root.querySelector("#dep-ops");
    var state = root.querySelector("#dep-state");
    var custom = root.querySelector("#dep-custom");
    var out = root.querySelector("[data-dep-output]");

    function decide() {
      var target, why, caution;
      if (custom.value === "yes" || ops.value === "gke") {
        target = "GKE (or a self-managed container platform)";
        why = "You need infrastructure control: custom networking, Kubernetes integration, or open-model serving.";
        caution = "You own scaling, ingress, secrets, session storage, and telemetry wiring. Budget for platform engineering.";
      } else if (ops.value === "agent_runtime") {
        target = "Agent Runtime";
        why = "Fully managed ADK runtime with Google-managed scaling and agent-platform integration.";
        caution = "It is a paid service. Confirm region support, quotas, and whether managed session services fit your data policy.";
      } else if (ops.value === "cloud_run") {
        target = "Cloud Run";
        why = "Container-based, portable, and a good fit for a custom FastAPI app or HTTP service.";
        caution = state.value === "persistent"
          ? "Set --session_service_uri and --artifact_service_uri; without them Cloud Run defaults to in-memory storage."
          : "In-memory defaults are fine only if losing state on instance recycling is acceptable.";
      } else {
        target = "Docker or another container host";
        why = "You need local, offline, or non-Google Cloud deployment.";
        caution = "You own everything: auth, scaling, persistence, upgrades, and observability.";
      }
      out.textContent = "Start with: " + target + "\n\nWhy: " + why + "\n\nWatch out: " + caution;
    }
    [ops, state, custom].forEach(function (s) { s.addEventListener("change", decide); });
    decide();
  }

  /* 16. Savings calculator */
  function savingsCalc(root, config) {
    root.innerHTML = shell(Object.assign({ icon: "∿" }, config),
      '<div class="field-row"><label for="sc-runs">Runs per day</label><output id="sc-runs-out">500</output><input id="sc-runs" type="range" min="50" max="5000" step="50" value="500"></div>' +
      '<div class="field-row"><label for="sc-agent">Tokens per run — autonomous agent</label><output id="sc-agent-out">5,152</output><input id="sc-agent" type="range" min="800" max="10000" step="50" value="5152"></div>' +
      '<div class="field-row"><label for="sc-workflow">Tokens per run — graph workflow</label><output id="sc-workflow-out">2,265</output><input id="sc-workflow" type="range" min="300" max="9000" step="50" value="2265"></div>' +
      '<div class="field-row"><label for="sc-price">Price per 1M tokens (USD)</label><output id="sc-price-out">$0.60</output><input id="sc-price" type="range" min="0.05" max="3" step="0.05" value="0.60"></div>' +
      '<div class="output-box"><div class="out-title">Illustrative monthly token cost</div><pre data-save-output></pre></div>'
    );
    var runs = root.querySelector("#sc-runs");
    var agent = root.querySelector("#sc-agent");
    var workflow = root.querySelector("#sc-workflow");
    var price = root.querySelector("#sc-price");
    var out = root.querySelector("[data-save-output]");
    function money(n) { return "$" + n.toFixed(2); }
    function comma(n) { return Number(n).toLocaleString("en-US"); }
    function calc() {
      var r = Number(runs.value), a = Number(agent.value), w = Number(workflow.value), p = Number(price.value);
      root.querySelector("#sc-runs-out").textContent = comma(r);
      root.querySelector("#sc-agent-out").textContent = comma(a);
      root.querySelector("#sc-workflow-out").textContent = comma(w);
      root.querySelector("#sc-price-out").textContent = "$" + p.toFixed(2);
      var aMonth = r * 30 * (a / 1000000) * p;
      var wMonth = r * 30 * (w / 1000000) * p;
      var saved = Math.max(0, aMonth - wMonth);
      var pct = aMonth > 0 ? (saved / aMonth) * 100 : 0;
      out.textContent =
        "Autonomous routing:  " + money(aMonth) + " / month\n" +
        "Graph routing:       " + money(wMonth) + " / month\n" +
        "Estimated savings:   " + money(saved) + " / month (" + pct.toFixed(1) + "%)\n\n" +
        "Token savings only. Latency, reliability, and blast-radius benefits are not priced here.\n" +
        "Source shape: Google's ADK 2.0 article example (5,152 -> 2,265 tokens). Use your own traces.";
    }
    [runs, agent, workflow, price].forEach(function (s) { s.addEventListener("input", calc); });
    calc();
  }

  /* 17. Capstone planner */
  function capstonePlanner(root, config) {
    root.innerHTML = shell(Object.assign({ icon: "✦" }, config),
      '<div class="form-grid">' +
        '<div class="form-field"><label for="cp-name">Project name</label><input id="cp-name" type="text" value="Campus Concierge" maxlength="60"></div>' +
        '<div class="form-field"><label for="cp-audience">Primary user</label><input id="cp-audience" type="text" value="First-year students" maxlength="80"></div>' +
        '<div class="form-field full"><label for="cp-job">Core job to be done</label><input id="cp-job" type="text" value="Answer course and study-room questions, and open facilities tickets" maxlength="160"></div>' +
        '<div class="form-field full"><label for="cp-tools">Tools (comma separated)</label><input id="cp-tools" type="text" value="search_courses, check_room_availability, create_ticket" maxlength="200"></div>' +
        '<div class="form-field"><label for="cp-risky">Irreversible action</label><input id="cp-risky" type="text" value="Submit a facilities ticket" maxlength="100"></div>' +
        '<div class="form-field"><label for="cp-deploy">Deployment target</label><select id="cp-deploy"><option>Agent Runtime</option><option>Cloud Run</option><option>GKE</option><option>Local Docker</option></select></div>' +
      '</div>' +
      '<div data-capstone-output></div>'
    );
    var ids = ["cp-name", "cp-audience", "cp-job", "cp-tools", "cp-risky", "cp-deploy"];
    var out = root.querySelector("[data-capstone-output]");
    function build() {
      var v = {};
      ids.forEach(function (id) { v[id] = root.querySelector("#" + id).value.trim() || "—"; });
      var tools = v["cp-tools"].split(",").map(function (s) { return s.trim(); }).filter(Boolean);
      var toolNodes = tools.map(function (t) { return "  tool:" + t; }).join("\n");
      var brief =
        "# " + v["cp-name"] + "\n\n" +
        "## Brief\n" +
        "- User: " + v["cp-audience"] + "\n" +
        "- Job: " + v["cp-job"] + "\n" +
        "- Tools: " + (tools.length ? tools.join(", ") : "—") + "\n" +
        "- Irreversible action: " + v["cp-risky"] + "\n" +
        "- Deployment target: " + v["cp-deploy"] + "\n\n" +
        "## Control plan\n" +
        "START -> intake_agent (single_turn, typed output) -> router (function)\n" +
        "router -> route map: in_scope -> evidence_node, unknown -> fallback_agent\n" +
        "evidence_node -> answer_agent (single_turn)\n" +
        "high_impact_tool -> human confirmation gate -> execution\n\n" +
        "## Tool contracts\n" +
        toolNodes + "\n\n" +
        "## Safety checklist\n" +
        "- [ ] Tool args validated in code\n" +
        "- [ ] Identity/tenant values come from trusted context\n" +
        "- [ ] " + v["cp-risky"] + " requires human confirmation\n" +
        "- [ ] Retrieved/tool text cannot change routes or trigger high-impact tools\n" +
        "- [ ] Input/output screening callback or plugin\n" +
        "- [ ] Max loop count and fallback path defined\n\n" +
        "## Evaluation set\n" +
        "- [ ] Happy path\n" +
        "- [ ] Missing information\n" +
        "- [ ] Out-of-scope request\n" +
        "- [ ] Tool failure\n" +
        "- [ ] Prompt-injection attempt\n" +
        "- [ ] Trajectory + final-response criteria in test_config.json\n\n" +
        "## Deployment note\n" +
        "- Target: " + v["cp-deploy"] + "\n" +
        "- Session storage: persistent service URI (not in-memory)\n" +
        "- Secrets: Secret Manager / workload identity\n" +
        "- Observability: traces on; sensitive content capture off\n" +
        "- Rollback: keep previous revision; run eval gate before promotion\n\n" +
        "## Starter layout\n" +
        "agent_project/\n" +
        "  __init__.py\n" +
        "  agent.py\n" +
        "  tools.py\n" +
        "  guardrails.py\n" +
        "  .env                # gitignored\n" +
        "  tests/test_tools.py\n" +
        "  tests/evals/campus.evalset.json\n" +
        "  tests/evals/test_config.json";
      out.innerHTML = copyBlock("capstone_brief.md", "markdown", brief);
    }
    ids.forEach(function (id) { root.querySelector("#" + id).addEventListener("input", build); root.querySelector("#" + id).addEventListener("change", build); });
    build();
  }

  window.ADK_WIDGETS = {
    "sort-agent-workflow": sortAgentWorkflow,
    "terminal-sim": terminalSim,
    "state-sorter": stateSorter,
    "checklist": checklist,
    "schema-builder": schemaBuilder,
    "delegation-sorter": delegationSorter,
    "graph-builder": graphBuilderV2,
    "trace-detective": traceDetective,
    "callback-picker": callbackPicker,
    "approval-sim": approvalSim,
    "mcp-decision": mcpDecision,
    "context-sorter": contextSorter,
    "eval-builder": evalBuilder,
    "trace-explorer": traceExplorer,
    "deployment-chooser": deploymentChooser,
    "savings-calc": savingsCalc,
    "capstone-planner": capstonePlanner
  };
})();
