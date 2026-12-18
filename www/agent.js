// Kano Agent — v3.8.0 «Instinct Phase 1»
// Today dashboard + tasks/reminders + memory notes + voice (Web Speech)
// + Image Studio presets + storyboard builder + projects. v3.8 adds the
// memory facts screen logic, approvals inbox, and device-context panel
// (Phase 1 of matching/beating the Instinct app — see audit 2026-12-18).
// All free, on-device (localStorage), no keys. UMD like vibe.js:
// window.Agent in the browser, require() in Node for test/agent.test.js.
// Pure logic first, DOM wiring guarded at the bottom (initAgentUI,
// called from app.js).
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.Agent = api;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : null, function () {
  "use strict";

  // ---------- presets (copied from kano-studio/data/presets/*.json) ----------
  var PRESETS = {
  "camera": [
    {
      "id": "static-lockoff",
      "name_en": "Static Lock-Off",
      "name_ar": "ثبات كامل",
      "prompt": "locked-off static camera, no movement, subject moves within frame"
    },
    {
      "id": "slow-push-in",
      "name_en": "Slow Push In",
      "name_ar": "اقتراب بطيء",
      "prompt": "camera slowly pushes in toward the subject, building intimacy"
    },
    {
      "id": "slow-pull-back",
      "name_en": "Slow Pull Back",
      "name_ar": "ابتعاد بطيء",
      "prompt": "camera slowly pulls back revealing more of the environment"
    },
    {
      "id": "dolly-zoom",
      "name_en": "Dolly Zoom",
      "name_ar": "زوم دوللي",
      "prompt": "dolly zoom effect, background warps while subject stays same size, vertigo feeling"
    },
    {
      "id": "tracking-left",
      "name_en": "Tracking Left",
      "name_ar": "تتبع لليسار",
      "prompt": "camera tracks smoothly to the left alongside the subject"
    },
    {
      "id": "follow-behind",
      "name_en": "Follow Behind",
      "name_ar": "متابعة من الخلف",
      "prompt": "camera follows behind the subject at shoulder height"
    },
    {
      "id": "orbit-90",
      "name_en": "Orbit 90",
      "name_ar": "دوران ربع دايرة",
      "prompt": "camera orbits 90 degrees around the subject in a smooth arc"
    },
    {
      "id": "crane-up",
      "name_en": "Crane Up",
      "name_ar": "رافعة لفوق",
      "prompt": "camera cranes upward revealing the scene from above"
    },
    {
      "id": "handheld-subtle",
      "name_en": "Subtle Handheld",
      "name_ar": "اهتزاز خفيف",
      "prompt": "subtle handheld breathing movement, intimate realism"
    },
    {
      "id": "whip-pan-left",
      "name_en": "Whip Pan Left",
      "name_ar": "مسح خاطف يسار",
      "prompt": "whip pan to the left with motion blur streaks"
    }
  ],
  "lighting": [
    {
      "id": "golden-hour",
      "name_en": "Golden Hour",
      "name_ar": "الساعة الذهبية",
      "prompt": "golden hour sunlight, long warm shadows"
    },
    {
      "id": "blue-hour",
      "name_en": "Blue Hour",
      "name_ar": "الساعة الزرقا",
      "prompt": "blue hour twilight, deep blue ambient with warm practicals"
    },
    {
      "id": "harsh-noon",
      "name_en": "Harsh Noon",
      "name_ar": "ضهر قاسي",
      "prompt": "harsh midday sun, hard shadows, high contrast"
    },
    {
      "id": "overcast-soft",
      "name_en": "Overcast Soft",
      "name_ar": "غيوم ناعمة",
      "prompt": "soft overcast daylight, even skin tones"
    },
    {
      "id": "rembrandt",
      "name_en": "Rembrandt",
      "name_ar": "ريمبراندت",
      "prompt": "Rembrandt lighting, triangle of light on cheek, chiaroscuro"
    },
    {
      "id": "neon-noir",
      "name_en": "Neon Noir",
      "name_ar": "نيون نوار",
      "prompt": "neon signs reflecting on wet skin, magenta and cyan"
    },
    {
      "id": "candlelight",
      "name_en": "Candlelight",
      "name_ar": "نور شمع",
      "prompt": "flickering candlelight, intimate warm pools of light"
    },
    {
      "id": "moonlight",
      "name_en": "Moonlight",
      "name_ar": "نور قمر",
      "prompt": "cool moonlight, silver-blue tones, deep shadows"
    },
    {
      "id": "window-light",
      "name_en": "Window Light",
      "name_ar": "نور شباك",
      "prompt": "soft window light with visible light falloff"
    },
    {
      "id": "blinds-shadows",
      "name_en": "Blinds Shadows",
      "name_ar": "ظلال ستاير",
      "prompt": "venetian blind shadow stripes across the scene"
    }
  ],
  "emotion": [
    {
      "id": "joy",
      "name_en": "Joy",
      "name_ar": "فرح",
      "prompt": "genuine joyful expression, bright eyes, relaxed smile"
    },
    {
      "id": "sadness",
      "name_en": "Sadness",
      "name_ar": "حزن",
      "prompt": "quiet sadness, glistening eyes, trembling lip"
    },
    {
      "id": "anger",
      "name_en": "Anger",
      "name_ar": "غضب",
      "prompt": "controlled anger, clenched jaw, intense stare"
    },
    {
      "id": "fear",
      "name_en": "Fear",
      "name_ar": "خوف",
      "prompt": "fear, wide eyes, shallow breathing"
    },
    {
      "id": "surprise",
      "name_en": "Surprise",
      "name_ar": "مفاجأة",
      "prompt": "surprised gasp, raised eyebrows"
    },
    {
      "id": "disgust",
      "name_en": "Disgust",
      "name_ar": "اشمئزاز",
      "prompt": "disgust, wrinkled nose, recoiling"
    },
    {
      "id": "love",
      "name_en": "Love",
      "name_ar": "حب",
      "prompt": "tender loving gaze, soft smile"
    },
    {
      "id": "determination",
      "name_en": "Determination",
      "name_ar": "إصرار",
      "prompt": "determined focus, steady gaze, set jaw"
    },
    {
      "id": "exhaustion",
      "name_en": "Exhaustion",
      "name_ar": "إرهاق",
      "prompt": "deep exhaustion, heavy eyelids, slumped shoulders"
    },
    {
      "id": "confidence",
      "name_en": "Confidence",
      "name_ar": "ثقة",
      "prompt": "quiet confidence, chin up, calm smirk"
    }
  ],
  "lens": [
    {
      "id": "anamorphic-40",
      "name_en": "Anamorphic 40mm",
      "name_ar": "أنامورفيك 40",
      "prompt": "anamorphic lens, oval bokeh, horizontal lens flares, widescreen cinema feel"
    },
    {
      "id": "spherical-35",
      "name_en": "Spherical 35mm",
      "name_ar": "35مم",
      "prompt": "35mm lens, natural perspective, mild depth"
    },
    {
      "id": "wide-16",
      "name_en": "Ultra Wide 16mm",
      "name_ar": "واسعة 16",
      "prompt": "16mm ultra-wide lens, exaggerated space and distortion at edges"
    },
    {
      "id": "wide-24",
      "name_en": "Wide 24mm",
      "name_ar": "واسعة 24",
      "prompt": "24mm wide lens, immersive environment"
    },
    {
      "id": "portrait-85",
      "name_en": "Portrait 85mm",
      "name_ar": "بورتريه 85",
      "prompt": "85mm portrait lens, creamy background blur, flattering face"
    },
    {
      "id": "tele-135",
      "name_en": "Telephoto 135mm",
      "name_ar": "تيلي 135",
      "prompt": "135mm telephoto compression, layered background"
    },
    {
      "id": "tele-200",
      "name_en": "Telephoto 200mm",
      "name_ar": "تيلي 200",
      "prompt": "200mm extreme compression, subject isolated from world"
    },
    {
      "id": "macro-100",
      "name_en": "Macro 100mm",
      "name_ar": "ماكرو",
      "prompt": "macro lens, extreme detail of textures and eyes"
    },
    {
      "id": "fisheye",
      "name_en": "Fisheye",
      "name_ar": "عين سمكة",
      "prompt": "fisheye lens, spherical distortion, skate-video energy"
    },
    {
      "id": "tilt-shift",
      "name_en": "Tilt-Shift Miniature",
      "name_ar": "مصغر",
      "prompt": "tilt-shift miniature effect, world looks like a tiny model"
    }
  ]
};

  function presetById(group, id) {
    var list = PRESETS[group] || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function presetPrompt(group, val) {
    if (!val) return "";
    if (typeof val === "object") return val.prompt || "";
    var p = presetById(group, val);
    return p ? p.prompt : String(val);
  }
  // Pure prompt compiler: subject + style + preset fragments, deduped.
  function compileImagePrompt(opts) {
    opts = opts || {};
    var parts = [opts.subject, opts.style,
      presetPrompt("camera", opts.camera), presetPrompt("lighting", opts.lighting),
      presetPrompt("emotion", opts.emotion), presetPrompt("lens", opts.lens),
      opts.extra];
    var seen = {}, out = [];
    parts.forEach(function (p) {
      p = String(p || "").trim().replace(/,\s*$/, "");
      if (p && !seen[p.toLowerCase()]) { seen[p.toLowerCase()] = 1; out.push(p); }
    });
    return out.join(", ");
  }

  // ---------- ids / greeting ----------
  var _seq = 0;
  function uid() { return (Date.now() % 2000000000) * 10 + ((_seq++) % 10); }
  function greeting(hour, lang, name) {
    var h = (hour == null ? new Date().getHours() : hour);
    var part = h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 22 ? "evening" : "night";
    var ar = { morning: "صباح الخير", afternoon: "نهارك سعيد", evening: "مساء الخير", night: "ليلة هادية" };
    var en = { morning: "Good morning", afternoon: "Good afternoon", evening: "Good evening", night: "Good night" };
    var base = (lang === "ar" ? ar : en)[part];
    return name ? base + (lang === "ar" ? " يا " : ", ") + name : base;
  }

  // ---------- tasks ----------
  function createTask(title, due, now) {
    title = String(title || "").trim();
    if (!title) return null;
    return { id: uid(), title: title, due: due ? Number(due) : null,
      done: false, createdAt: now || Date.now(), notified: false };
  }
  function sortTasks(tasks) {
    return (tasks || []).slice().sort(function (a, b) {
      if (!!a.done !== !!b.done) return a.done ? 1 : -1;
      var da = a.due == null ? Infinity : a.due, db = b.due == null ? Infinity : b.due;
      if (da !== db) return da - db;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });
  }
  function sameDay(ts, ref) {
    var a = new Date(ts), b = new Date(ref);
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }
  function dueToday(tasks, now) {
    now = now || Date.now();
    return sortTasks((tasks || []).filter(function (t) {
      return !t.done && t.due != null && (sameDay(t.due, now) || t.due < now);
    }));
  }
  function toggleTask(tasks, id) {
    (tasks || []).forEach(function (t) { if (t.id === id) { t.done = !t.done; t.notified = false; } });
    return tasks;
  }
  function updateTask(tasks, id, patch) {
    (tasks || []).forEach(function (t) {
      if (t.id === id) { if (patch.title != null) t.title = String(patch.title).trim() || t.title;
        if ("due" in patch) t.due = patch.due ? Number(patch.due) : null; t.notified = false; }
    });
    return tasks;
  }
  function removeTask(tasks, id) { return (tasks || []).filter(function (t) { return t.id !== id; }); }

  // ---------- memory notes ----------
  function createNote(title, body, now) {
    title = String(title || "").trim(); body = String(body || "").trim();
    if (!title && !body) return null;
    return { id: uid(), title: title || body.slice(0, 40), body: body,
      pinned: false, createdAt: now || Date.now(), updatedAt: now || Date.now() };
  }
  function sortNotes(notes) {
    return (notes || []).slice().sort(function (a, b) {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }
  function searchNotes(notes, q) {
    q = String(q || "").trim().toLowerCase();
    var list = sortNotes(notes);
    if (!q) return list;
    return list.filter(function (n) {
      return (n.title + " " + n.body).toLowerCase().indexOf(q) !== -1;
    });
  }
  function togglePin(notes, id) {
    (notes || []).forEach(function (n) { if (n.id === id) n.pinned = !n.pinned; });
    return notes;
  }
  function updateNote(notes, id, patch, now) {
    (notes || []).forEach(function (n) {
      if (n.id === id) { if (patch.title != null) n.title = String(patch.title).trim() || n.title;
        if (patch.body != null) n.body = String(patch.body).trim();
        n.updatedAt = now || Date.now(); }
    });
    return notes;
  }
  function removeNote(notes, id) { return (notes || []).filter(function (n) { return n.id !== id; }); }
  // String injected into the chat system prompt (pinned first, capped).
  function memoryContext(notes, limit) {
    var list = sortNotes(notes).slice(0, limit || 12);
    if (!list.length) return "";
    return list.map(function (n, i) {
      return (i + 1) + ". " + n.title + (n.body && n.body !== n.title ? ": " + n.body : "");
    }).join("\n");
  }

  // ---------- memory facts (v3.8 «الذاكرة») ----------
  // Facts about Ahmed: {id, text, createdAt, updatedAt}. Pre-v3.8 the app
  // stored plain strings — normalizeFacts migrates them losslessly.
  function createFact(text, now) {
    text = String(text || "").trim();
    if (!text) return null;
    return { id: uid(), text: text, createdAt: now || Date.now(), updatedAt: now || Date.now() };
  }
  function normalizeFacts(list, now) {
    var out = [], seen = {};
    (Array.isArray(list) ? list : []).forEach(function (f) {
      var fact = null;
      if (typeof f === "string") fact = createFact(f, now);
      else if (f && typeof f.text === "string" && f.text.trim()) {
        fact = { id: f.id || uid(), text: f.text.trim(),
          createdAt: f.createdAt || now || Date.now(),
          updatedAt: f.updatedAt || f.createdAt || now || Date.now() };
      }
      if (fact && !seen[fact.text]) { seen[fact.text] = 1; out.push(fact); }
    });
    return out;
  }
  function addFact(facts, text, now) {
    var fact = createFact(text, now);
    if (!fact) return null;
    var dup = (facts || []).some(function (f) { return f.text === fact.text; });
    if (dup) return null;
    facts.push(fact);
    return fact;
  }
  function updateFact(facts, id, text, now) {
    text = String(text || "").trim();
    if (!text) return null;
    var hit = null;
    (facts || []).forEach(function (f) {
      if (f.id === id) { f.text = text; f.updatedAt = now || Date.now(); hit = f; }
    });
    return hit;
  }
  function removeFact(facts, id) {
    return (facts || []).filter(function (f) { return f.id !== id; });
  }
  function searchFacts(facts, q) {
    q = String(q || "").trim().toLowerCase();
    var list = (facts || []).slice();
    if (!q) return list;
    return list.filter(function (f) { return f.text.toLowerCase().indexOf(q) !== -1; });
  }
  // Numbered facts string for the chat system prompt.
  function factsContext(facts, limit) {
    var list = (facts || []).slice(0, limit || 40);
    if (!list.length) return "";
    return list.map(function (f, i) { return (i + 1) + ". " + f.text; }).join("\n");
  }

  // ---------- approvals inbox (v3.8 «الموافقات») ----------
  // Agent-proposed actions wait here as cards; nothing executes until
  // Ahmed approves. Decided items move to a persisted log.
  // Proposal: {id, type, title, detail, payload, status, createdAt, decidedAt}
  // Known types: "task" (payload {title, due}), "info" (no-op, e.g. welcome).
  function createProposal(type, title, detail, payload, now) {
    title = String(title || "").trim();
    if (!title) return null;
    return { id: uid(), type: type || "info", title: title,
      detail: String(detail || "").trim(), payload: payload || {},
      status: "pending", createdAt: now || Date.now(), decidedAt: null };
  }
  function pendingProposals(list) {
    return (list || []).filter(function (p) { return p && p.status === "pending"; })
      .slice().sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
  }
  // Decide a pending proposal. Returns {proposal, pending, log} — proposal
  // is null when the id is unknown or already decided (no double-execute).
  function decideProposal(pending, log, id, approved, now) {
    var hit = null;
    var rest = [];
    (pending || []).forEach(function (p) {
      if (p && p.id === id && p.status === "pending" && !hit) hit = p;
      else rest.push(p);
    });
    if (!hit) return { proposal: null, pending: pending || [], log: log || [] };
    hit.status = approved ? "approved" : "rejected";
    hit.decidedAt = now || Date.now();
    var newLog = [hit].concat(log || []).slice(0, 100);
    return { proposal: hit, pending: rest, log: newLog };
  }

  // ---------- device context (v3.8 «سياق الجهاز») ----------
  // Pure formatter: ctx = {now, timeZone, online, battery:{level,charging}|null,
  // location:{lat,lon,accuracy}|null, clipboard:string|null}.
  // Location/clipboard lines appear only when present in ctx — the caller
  // gates them behind Ahmed's toggle/tap, never silently.
  function formatDeviceContext(ctx, lang) {
    ctx = ctx || {};
    var ar = lang !== "en";
    var lines = [];
    var now = ctx.now ? new Date(ctx.now) : new Date();
    lines.push((ar ? "الوقت دلوقتي: " : "Local time: ")
      + now.toLocaleString(ar ? "ar-EG" : "en-GB")
      + (ctx.timeZone ? " (" + ctx.timeZone + ")" : ""));
    if (ctx.online != null) {
      lines.push(ar ? (ctx.online ? "النت: شغال" : "النت: مقطوع")
        : (ctx.online ? "Online" : "Offline"));
    }
    if (ctx.battery && ctx.battery.level != null) {
      lines.push((ar ? "البطارية: " : "Battery: ") + Math.round(ctx.battery.level * 100) + "%"
        + (ctx.battery.charging ? (ar ? " (بتتشحن)" : " (charging)") : ""));
    }
    if (ctx.location && ctx.location.lat != null && ctx.location.lon != null) {
      lines.push((ar ? "الموقع التقريبي: " : "Approx location: ")
        + Number(ctx.location.lat).toFixed(3) + ", " + Number(ctx.location.lon).toFixed(3)
        + (ctx.location.accuracy ? " (±" + Math.round(ctx.location.accuracy) + "m)" : ""));
    }
    if (ctx.clipboard) {
      lines.push((ar ? "آخر حاجة نسخها: «" : "Clipboard: “")
        + String(ctx.clipboard).slice(0, 200) + (ar ? "»" : "”"));
    }
    return lines.join("\n");
  }

  // ---------- storyboard ----------
  var SHOT_TYPES = [
    { ar: "لقطة تأسيسية واسعة", en: "Extreme wide / establishing" },
    { ar: "لقطة واسعة", en: "Wide shot" },
    { ar: "لقطة متوسطة", en: "Medium shot" },
    { ar: "لقطة قريبة", en: "Close-up" },
    { ar: "لقطة قريبة جدًا", en: "Extreme close-up" },
    { ar: "من فوق الكتف", en: "Over-the-shoulder" },
    { ar: "زاوية منخفضة", en: "Low angle" },
    { ar: "لقطة أخيرة واسعة", en: "Final wide" },
  ];
  function splitSentences(text) {
    return String(text || "").split(/[.!؟?\n؛;]+/).map(function (s) { return s.trim(); })
      .filter(Boolean);
  }
  function generateStoryboard(idea, count) {
    idea = String(idea || "").trim();
    count = Math.max(1, Math.min(30, parseInt(count, 10) || 6));
    var sentences = splitSentences(idea);
    if (!sentences.length) sentences = [idea || "مشهد بدون عنوان"];
    var shots = [];
    for (var i = 0; i < count; i++) {
      var line = sentences[i % sentences.length];
      var type = i === 0 ? SHOT_TYPES[0] : i === count - 1 && count > 2 ? SHOT_TYPES[7]
        : SHOT_TYPES[1 + (i % 6)];
      var cam = PRESETS.camera[i % PRESETS.camera.length];
      shots.push({
        n: i + 1, shotType: type.ar + " (" + type.en + ")",
        cameraId: cam.id, camera: cam.name_ar + " (" + cam.name_en + ")",
        description: line,
        dialogue: "«" + line.slice(0, 80) + "»",
        vo: "",
        duration: i === 0 || i === count - 1 ? 4 : 3,
        imagePrompt: compileImagePrompt({ subject: line, style: "cinematic, photorealistic", camera: cam.id }),
      });
    }
    return { title: sentences[0].slice(0, 60), idea: idea, shots: shots,
      totalDuration: shots.reduce(function (s, x) { return s + x.duration; }, 0) };
  }
  function storyboardToText(sb) {
    if (!sb) return "";
    var lines = ["Storyboard: " + (sb.title || ""), "الفكرة: " + (sb.idea || ""),
      "المدة الكلية: " + (sb.totalDuration || 0) + " ثانية", ""];
    (sb.shots || []).forEach(function (s) {
      lines.push("لقطة " + s.n + " — " + s.shotType + " | كاميرا: " + s.camera + " | " + s.duration + "ث");
      lines.push("  الوصف: " + s.description);
      if (s.dialogue) lines.push("  حوار: " + s.dialogue);
      if (s.vo) lines.push("  تعليق صوتي: " + s.vo);
      lines.push("  برومبت صورة: " + s.imagePrompt, "");
    });
    return lines.join("\n");
  }

  // ---------- projects ----------
  function createProject(name, now) {
    name = String(name || "").trim();
    if (!name) return null;
    return { id: uid(), name: name, createdAt: now || Date.now(),
      updatedAt: now || Date.now(), creations: [] };
  }
  function addCreation(project, creation, now) {
    if (!project || !creation) return project;
    project.creations = project.creations || [];
    project.creations.unshift({
      id: creation.id || uid(), type: creation.type || "note",
      title: String(creation.title || "").slice(0, 200),
      url: creation.url || "", prompt: creation.prompt || "",
      text: creation.text || "", createdAt: creation.createdAt || now || Date.now(),
    });
    project.updatedAt = now || Date.now();
    return project;
  }
  function recentProjects(projects, n) {
    return (projects || []).slice().sort(function (a, b) {
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    }).slice(0, n || 5);
  }
  function exportProjects(projects) {
    return JSON.stringify({ app: "non-human-kano-agent", version: "3.8.0",
      exportedAt: new Date().toISOString(), projects: projects || [] }, null, 2);
  }
  function importProjects(json) {
    var data = typeof json === "string" ? JSON.parse(json) : json;
    var list = Array.isArray(data) ? data : data && data.projects;
    if (!Array.isArray(list)) throw new Error("invalid backup: no projects array");
    return list.filter(function (p) { return p && p.name; }).map(function (p) {
      return { id: p.id || uid(), name: String(p.name),
        createdAt: p.createdAt || Date.now(), updatedAt: p.updatedAt || Date.now(),
        creations: Array.isArray(p.creations) ? p.creations : [] };
    });
  }

  // ---------- voice support (pure checks) ----------
  function sttSupported(win) {
    win = win || (typeof window !== "undefined" ? window : null);
    return !!(win && (win.SpeechRecognition || win.webkitSpeechRecognition));
  }
  function ttsSupported(win) {
    win = win || (typeof window !== "undefined" ? window : null);
    return !!(win && win.speechSynthesis && win.SpeechSynthesisUtterance);
  }

  var api = {
    VERSION: "3.8.0", PRESETS: PRESETS, presetById: presetById,
    compileImagePrompt: compileImagePrompt, greeting: greeting, uid: uid,
    createTask: createTask, sortTasks: sortTasks, dueToday: dueToday,
    toggleTask: toggleTask, updateTask: updateTask, removeTask: removeTask,
    createNote: createNote, sortNotes: sortNotes, searchNotes: searchNotes,
    togglePin: togglePin, updateNote: updateNote, removeNote: removeNote,
    memoryContext: memoryContext,
    createFact: createFact, normalizeFacts: normalizeFacts, addFact: addFact,
    updateFact: updateFact, removeFact: removeFact, searchFacts: searchFacts,
    factsContext: factsContext,
    createProposal: createProposal, pendingProposals: pendingProposals,
    decideProposal: decideProposal,
    formatDeviceContext: formatDeviceContext,
    generateStoryboard: generateStoryboard, storyboardToText: storyboardToText,
    createProject: createProject, addCreation: addCreation,
    recentProjects: recentProjects, exportProjects: exportProjects,
    importProjects: importProjects,
    sttSupported: sttSupported, ttsSupported: ttsSupported,
    initAgentUI: initAgentUI,
  };

  // ================= DOM wiring (browser only) =================
  function initAgentUI(opts) {
    if (typeof document === "undefined") return null;
    opts = opts || {};
    var $ = function (id) { return document.getElementById(id); };
    if (!$("tab-agent")) return null;
    var lang = function () { return opts.getLang && opts.getLang() === "en" ? "en" : "ar"; };
    var L = function (ar, en) { return lang() === "ar" ? ar : en; };
    function load(key, fb) { try { return JSON.parse(localStorage.getItem(key) || "null") || fb; } catch (e) { return fb; } }
    function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* full/blocked */ } }
    var tasks = load("kano_tasks", []), notes = load("kano_notes", []),
        projects = load("kano_projects", []), storyboard = load("kano_storyboard", null);
    // v3.8: approvals inbox + device-context prefs
    var approvals = load("kano_approvals", []), approvalsLog = load("kano_approvals_log", []);
    var devicePrefs = load("kano_device_ctx", { share: false, location: null, clipboard: null });
    var editingTask = null, editingNote = null, selectedProject = null, lastImage = null;
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    function fmt(ts) { return ts ? new Date(ts).toLocaleString(lang() === "ar" ? "ar-EG" : "en-GB") : ""; }
    function download(name, content, type) {
      var url = content instanceof Blob ? URL.createObjectURL(content)
        : URL.createObjectURL(new Blob([content], { type: type || "text/plain;charset=utf-8" }));
      var a = el("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }

    // ----- dashboard -----
    function renderDashboard() {
      var g = $("dashGreeting"); if (!g) return;
      g.textContent = greeting(null, lang(), opts.getUserName && opts.getUserName()) + " 👋";
      $("dashDate").textContent = new Date().toLocaleDateString(lang() === "ar" ? "ar-EG" : "en-GB",
        { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      var today = dueToday(tasks);
      var box = $("dashTasks"); box.innerHTML = "";
      if (!today.length) box.appendChild(el("p", "hint", L("مفيش مهام مستحقة النهاردة — يومك فاضي 🎉", "Nothing due today 🎉")));
      today.slice(0, 5).forEach(function (t) {
        var row = el("div", "agent-row" + (t.due < Date.now() ? " overdue" : ""));
        row.appendChild(el("span", null, (t.due < Date.now() ? "⏰ " : "• ") + t.title + " — " + fmt(t.due)));
        box.appendChild(row);
      });
      var pb = $("dashProjects"); pb.innerHTML = "";
      var recent = recentProjects(projects, 4);
      if (!recent.length) pb.appendChild(el("p", "hint", L("لسه مفيش مشاريع — اعمل أول مشروع تحت 👇", "No projects yet — create one below 👇")));
      recent.forEach(function (p) {
        var row = el("div", "agent-row");
        row.appendChild(el("span", null, "📁 " + p.name + " (" + (p.creations || []).length + ")"));
        pb.appendChild(row);
      });
    }
    document.querySelectorAll("[data-quick]").forEach(function (b) {
      b.addEventListener("click", function () {
        var q = b.dataset.quick;
        if (q === "chat") opts.switchTab("tab-chat");
        else if (q === "image") { opts.switchTab("tab-create"); var i = $("imgPrompt"); if (i) i.focus(); }
        else if (q === "video" || q === "music") opts.switchTab("tab-vibe");
        else if (q === "note") { var n = $("noteTitle"); if (n) { n.focus(); n.scrollIntoView({ behavior: "smooth" }); } }
      });
    });

    // ----- tasks -----
    function renderTasks() {
      var ul = $("taskList"); ul.innerHTML = "";
      var list = sortTasks(tasks);
      if (!list.length) ul.appendChild(el("li", "agent-empty", L("مفيش مهام لسه — ضيف أول مهمة فوق ✍️", "No tasks yet ✍️")));
      list.forEach(function (t) {
        var li = el("li", "agent-item" + (t.done ? " done" : "") + (!t.done && t.due && t.due < Date.now() ? " overdue" : ""));
        var chk = el("input"); chk.type = "checkbox"; chk.checked = !!t.done;
        chk.setAttribute("aria-label", t.title);
        chk.addEventListener("change", function () {
          toggleTask(tasks, t.id); save("kano_tasks", tasks);
          if (t.done && opts.cancelNotification) opts.cancelNotification(t);
          renderTasks(); renderDashboard();
        });
        var main = el("span", "agent-main", t.title + (t.due ? " — " + fmt(t.due) : ""));
        var edit = el("button", "agent-mini", "✏️");
        edit.addEventListener("click", function () {
          editingTask = t.id; $("taskTitle").value = t.title;
          $("taskDue").value = t.due ? new Date(t.due - new Date(t.due).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
          $("taskAddBtn").textContent = L("احفظ التعديل", "Save edit"); $("taskTitle").focus();
        });
        var del = el("button", "agent-mini", "✕");
        del.addEventListener("click", function () {
          if (opts.cancelNotification) opts.cancelNotification(t);
          tasks = removeTask(tasks, t.id); save("kano_tasks", tasks); renderTasks(); renderDashboard();
        });
        li.append(chk, main, edit, del); ul.appendChild(li);
      });
    }
    $("taskAddBtn").addEventListener("click", function () {
      var title = $("taskTitle").value.trim();
      var due = $("taskDue").value ? new Date($("taskDue").value).getTime() : null;
      if (!title) { $("taskStatus").textContent = L("اكتب عنوان المهمة الأول.", "Write the task title first."); return; }
      var task;
      if (editingTask) { updateTask(tasks, editingTask, { title: title, due: due });
        task = tasks.filter(function (x) { return x.id === editingTask; })[0]; editingTask = null;
        $("taskAddBtn").textContent = L("ضيف مهمة", "Add task"); }
      else { task = createTask(title, due); tasks.push(task); }
      save("kano_tasks", tasks);
      $("taskTitle").value = ""; $("taskDue").value = "";
      renderTasks(); renderDashboard();
      if (task && task.due && task.due > Date.now() && opts.scheduleNotification) {
        opts.scheduleNotification(task).then(function (msg) { $("taskStatus").textContent = msg || ""; });
      } else $("taskStatus").textContent = L("اتحفظت ✅", "Saved ✅");
    });

    // ----- notes -----
    function renderNotes() {
      var ul = $("noteList"); ul.innerHTML = "";
      var list = searchNotes(notes, $("noteSearch").value);
      if (!list.length) ul.appendChild(el("li", "agent-empty",
        notes.length ? L("مفيش نتائج للبحث ده.", "No matches.") : L("مفيش ملاحظات لسه — اكتب أول واحدة 📝", "No notes yet 📝")));
      list.forEach(function (n) {
        var li = el("li", "agent-item" + (n.pinned ? " pinned" : ""));
        var main = el("span", "agent-main", (n.pinned ? "📌 " : "") + n.title + (n.body ? " — " + n.body.slice(0, 90) : ""));
        var pin = el("button", "agent-mini", n.pinned ? "📍" : "📌");
        pin.addEventListener("click", function () { togglePin(notes, n.id); save("kano_notes", notes); renderNotes(); });
        var edit = el("button", "agent-mini", "✏️");
        edit.addEventListener("click", function () { editingNote = n.id;
          $("noteTitle").value = n.title; $("noteBody").value = n.body;
          $("noteAddBtn").textContent = L("احفظ التعديل", "Save edit"); $("noteTitle").focus(); });
        var del = el("button", "agent-mini", "✕");
        del.addEventListener("click", function () { notes = removeNote(notes, n.id); save("kano_notes", notes); renderNotes(); });
        li.append(main, pin, edit, del); ul.appendChild(li);
      });
    }
    $("noteAddBtn").addEventListener("click", function () {
      if (editingNote) { updateNote(notes, editingNote, { title: $("noteTitle").value, body: $("noteBody").value });
        editingNote = null; $("noteAddBtn").textContent = L("احفظ ملاحظة", "Save note"); }
      else { var n = createNote($("noteTitle").value, $("noteBody").value);
        if (!n) { $("noteStatus").textContent = L("اكتب حاجة الأول.", "Write something first."); return; } notes.push(n); }
      save("kano_notes", notes); $("noteTitle").value = ""; $("noteBody").value = "";
      $("noteStatus").textContent = L("اتحفظت — وهفتكرها في الشات 🧠", "Saved — I'll remember it in chat 🧠");
      renderNotes();
    });
    $("noteSearch").addEventListener("input", renderNotes);

    // ----- image studio presets -----
    function fillPresetSelect(id, group) {
      var sel = $(id); if (!sel) return; var cur = sel.value; sel.innerHTML = "";
      var none = el("option", null, L("— بدون —", "— none —")); none.value = ""; sel.appendChild(none);
      PRESETS[group].forEach(function (p) {
        var o = el("option", null, lang() === "ar" ? p.name_ar + " (" + p.name_en + ")" : p.name_en);
        o.value = p.id; sel.appendChild(o);
      });
      sel.value = cur || "";
    }
    function currentCompiled() {
      return compileImagePrompt({
        subject: $("imgPrompt") ? $("imgPrompt").value.trim() : "",
        style: $("imgStyle") ? $("imgStyle").value : "",
        camera: $("presetCamera").value, lighting: $("presetLighting").value,
        emotion: $("presetEmotion").value, lens: $("presetLens").value });
    }
    function refreshCompiled() { var c = $("compiledPrompt"); if (c) c.textContent = currentCompiled() || L("البرومبت النهائي هيظهر هنا…", "Compiled prompt preview…"); }
    ["presetCamera", "presetLighting", "presetEmotion", "presetLens", "imgStyle"].forEach(function (id) {
      if ($(id)) $(id).addEventListener("change", refreshCompiled);
    });
    if ($("imgPrompt")) $("imgPrompt").addEventListener("input", refreshCompiled);
    function fillProjectSelects() {
      ["imgProjectSelect"].forEach(function (id) {
        var sel = $(id); if (!sel) return; var cur = sel.value; sel.innerHTML = "";
        if (!projects.length) { var o = el("option", null, L("— اعمل مشروع الأول —", "— create a project first —")); o.value = ""; sel.appendChild(o); }
        projects.forEach(function (p) { var o = el("option", null, p.name); o.value = String(p.id); sel.appendChild(o); });
        if (cur) sel.value = cur;
      });
    }
    if ($("imgSaveBtn")) $("imgSaveBtn").addEventListener("click", function () {
      if (!lastImage) { $("imgAgentStatus").textContent = L("ولّد صورة الأول.", "Generate an image first."); return; }
      var pid = Number($("imgProjectSelect").value);
      var p = projects.filter(function (x) { return x.id === pid; })[0];
      if (!p) { $("imgAgentStatus").textContent = L("اختار/اعمل مشروع الأول من تبويب كانو.", "Create a project first (Kano tab)."); return; }
      addCreation(p, { type: "image", title: lastImage.prompt.slice(0, 80), url: lastImage.url, prompt: lastImage.prompt });
      save("kano_projects", projects); renderProjects(); renderDashboard();
      $("imgAgentStatus").textContent = L("اتحفظت في مشروع «" + p.name + "» 📁", "Saved to project 📁");
    });
    if ($("imgShareBtn")) $("imgShareBtn").addEventListener("click", function () {
      if (!lastImage) { $("imgAgentStatus").textContent = L("ولّد صورة الأول.", "Generate an image first."); return; }
      if (navigator.share) navigator.share({ title: "Non-Human", text: lastImage.prompt, url: lastImage.url })
        .catch(function () { /* user cancelled */ });
      else { var a = el("a"); a.href = lastImage.url; a.download = "kano-image.jpg"; a.target = "_blank";
        document.body.appendChild(a); a.click(); a.remove();
        $("imgAgentStatus").textContent = L("المشاركة مش متاحة هنا — حمّلتها بدل كده ⬇", "Share unavailable — downloading instead ⬇"); }
    });

    // ----- storyboard -----
    function renderStoryboard() {
      var box = $("sbList"); box.innerHTML = "";
      if (!storyboard || !storyboard.shots || !storyboard.shots.length) {
        box.appendChild(el("p", "hint", L("اكتب فكرتك ودوس «اعمل الستوري بورد» 🎬", "Write your idea and build the storyboard 🎬"))); return;
      }
      storyboard.shots.forEach(function (s, idx) {
        var card = el("div", "agent-card");
        card.appendChild(el("strong", null, L("لقطة ", "Shot ") + s.n + " — " + s.shotType + " · " + s.duration + L("ث", "s")));
        function field(label, key, area) {
          var lab = el("label", "agent-field", label);
          var inp = el(area ? "textarea" : "input"); inp.value = s[key] || "";
          inp.addEventListener("input", function () { s[key] = inp.value;
            if (key === "description") s.imagePrompt = compileImagePrompt({ subject: s.description, style: "cinematic, photorealistic", camera: s.cameraId });
            save("kano_storyboard", storyboard); });
          lab.appendChild(inp); card.appendChild(lab);
        }
        field(L("الوصف", "Description"), "description", true);
        field(L("حوار", "Dialogue"), "dialogue");
        field(L("تعليق صوتي", "Voice-over"), "vo");
        var row = el("div", "vibe-actions");
        var toImg = el("button", null, L("🖼 للصورة", "🖼 To image"));
        toImg.addEventListener("click", function () {
          if ($("imgPrompt")) $("imgPrompt").value = s.description;
          if ($("presetCamera")) $("presetCamera").value = s.cameraId || "";
          refreshCompiled(); opts.switchTab("tab-create");
        });
        var toVibe = el("button", null, L("🎬 للفايب", "🎬 To Vibe"));
        toVibe.addEventListener("click", function () {
          if ($("vibeTitle")) $("vibeTitle").value = (storyboard.title || "").slice(0, 40);
          if ($("vibeSub")) $("vibeSub").value = s.dialogue || s.description;
          if ($("vibePrompt")) { $("vibePrompt").value = s.description;
            $("vibePrompt").dispatchEvent(new Event("input", { bubbles: true })); }
          opts.switchTab("tab-vibe");
        });
        row.append(toImg, toVibe); card.appendChild(row); box.appendChild(card);
        void idx;
      });
    }
    $("sbGenBtn").addEventListener("click", function () {
      var idea = $("sbIdea").value.trim();
      if (!idea) { $("sbStatus").textContent = L("اكتب الفكرة الأول.", "Write the idea first."); return; }
      storyboard = generateStoryboard(idea, $("sbCount").value);
      if ($("sbTitle").value.trim()) storyboard.title = $("sbTitle").value.trim();
      save("kano_storyboard", storyboard); renderStoryboard();
      $("sbStatus").textContent = L("جاهز: " + storyboard.shots.length + " لقطة، " + storyboard.totalDuration + " ثانية 🎬",
        "Ready: " + storyboard.shots.length + " shots, " + storyboard.totalDuration + "s 🎬");
    });
    $("sbExportBtn").addEventListener("click", function () {
      if (!storyboard) { $("sbStatus").textContent = L("اعمل ستوري بورد الأول.", "Build one first."); return; }
      download("storyboard.txt", storyboardToText(storyboard));
    });
    $("sbPrintBtn").addEventListener("click", function () {
      if (!storyboard) { $("sbStatus").textContent = L("اعمل ستوري بورد الأول.", "Build one first."); return; }
      var w = window.open("", "_blank");
      if (!w) { $("sbStatus").textContent = L("النافذة اتمنعت — استخدم التصدير النصي.", "Popup blocked — use text export."); return; }
      var pre = w.document.createElement("pre");
      pre.textContent = storyboardToText(storyboard);
      pre.style.cssText = "font-family:sans-serif;white-space:pre-wrap;direction:rtl;padding:20px;line-height:1.8";
      w.document.body.appendChild(pre); w.document.title = storyboard.title || "Storyboard"; w.print();
    });
    $("sbSaveProjectBtn").addEventListener("click", function () {
      if (!storyboard) { $("sbStatus").textContent = L("اعمل ستوري بورد الأول.", "Build one first."); return; }
      var p = projects.filter(function (x) { return x.id === selectedProject; })[0] || projects[0];
      if (!p) { $("sbStatus").textContent = L("اعمل مشروع الأول تحت 👇", "Create a project below 👇"); return; }
      addCreation(p, { type: "storyboard", title: storyboard.title, text: storyboardToText(storyboard) });
      save("kano_projects", projects); renderProjects(); renderDashboard();
      $("sbStatus").textContent = L("اتحفظ في «" + p.name + "» 📁", "Saved to project 📁");
    });

    // ----- projects -----
    function renderProjects() {
      var ul = $("projList"); ul.innerHTML = "";
      if (!projects.length) ul.appendChild(el("li", "agent-empty", L("مفيش مشاريع لسه 📁", "No projects yet 📁")));
      recentProjects(projects, 50).forEach(function (p) {
        var li = el("li", "agent-item" + (p.id === selectedProject ? " pinned" : ""));
        var main = el("span", "agent-main", "📁 " + p.name + " (" + (p.creations || []).length + ")");
        var open = el("button", "agent-mini", L("افتح", "Open"));
        open.addEventListener("click", function () { selectedProject = p.id; renderProjects(); });
        var del = el("button", "agent-mini", "✕");
        del.addEventListener("click", function () {
          if (!confirm(L("تمسح مشروع «" + p.name + "»؟", "Delete project?"))) return;
          projects = projects.filter(function (x) { return x.id !== p.id; });
          if (selectedProject === p.id) selectedProject = null;
          save("kano_projects", projects); renderProjects(); renderDashboard(); fillProjectSelects();
        });
        li.append(main, open, del); ul.appendChild(li);
      });
      var detail = $("projDetail"); detail.innerHTML = "";
      var sel = projects.filter(function (x) { return x.id === selectedProject; })[0];
      if (sel) {
        detail.appendChild(el("h4", null, "📁 " + sel.name));
        if (!(sel.creations || []).length) detail.appendChild(el("p", "hint", L("المشروع فاضي — احفظ صورة أو ستوري بورد فيه.", "Empty project.")));
        (sel.creations || []).forEach(function (c) {
          var card = el("div", "agent-card");
          card.appendChild(el("strong", null, c.type + " — " + (c.title || "")));
          if (c.type === "image" && c.url) { var im = el("img", "agent-thumb"); im.src = c.url; im.alt = c.title || ""; card.appendChild(im); }
          if (c.prompt) card.appendChild(el("p", "hint", c.prompt));
          if (c.text) card.appendChild(el("pre", "agent-pre", c.text.slice(0, 600)));
          if (c.url && c.type !== "image") { var a = el("a", null, c.url); a.href = c.url; a.target = "_blank"; card.appendChild(a); }
          detail.appendChild(card);
        });
      }
      fillProjectSelects();
    }
    $("projAddBtn").addEventListener("click", function () {
      var p = createProject($("projName").value);
      if (!p) { $("projStatus").textContent = L("اكتب اسم المشروع.", "Write a project name."); return; }
      projects.push(p); selectedProject = p.id; save("kano_projects", projects);
      $("projName").value = ""; renderProjects(); renderDashboard();
      $("projStatus").textContent = L("اتعمل مشروع «" + p.name + "» ✅", "Project created ✅");
    });
    $("creationAddBtn").addEventListener("click", function () {
      var p = projects.filter(function (x) { return x.id === selectedProject; })[0];
      if (!p) { $("projStatus").textContent = L("افتح مشروع الأول.", "Open a project first."); return; }
      addCreation(p, { type: $("creationType").value, title: $("creationTitle").value || $("creationType").value,
        url: $("creationUrl").value.trim() });
      save("kano_projects", projects); $("creationTitle").value = ""; $("creationUrl").value = "";
      renderProjects(); renderDashboard();
    });
    $("projExportBtn").addEventListener("click", function () {
      download("kano-projects-backup.json", exportProjects(projects), "application/json");
      $("projStatus").textContent = L("النسخة الاحتياطية اتحمّلت ⬇", "Backup downloaded ⬇");
    });
    $("projImportInput").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      f.text().then(function (txt) {
        try { projects = importProjects(txt); selectedProject = projects[0] ? projects[0].id : null;
          save("kano_projects", projects); renderProjects(); renderDashboard();
          $("projStatus").textContent = L("استوردت " + projects.length + " مشروع ✅", "Imported " + projects.length + " projects ✅");
        } catch (err) { $("projStatus").textContent = L("الملف مش صالح: ", "Invalid file: ") + err.message; }
      });
      e.target.value = "";
    });

    // ----- approvals inbox (v3.8) -----
    // Proposed agent actions wait as cards; approving a "task" proposal
    // creates the real task + notification through the existing flow.
    function saveApprovals() { save("kano_approvals", approvals); save("kano_approvals_log", approvalsLog); }
    function propose(type, title, detail, payload) {
      var p = createProposal(type, title, detail, payload);
      if (!p) return null;
      approvals.push(p); saveApprovals(); renderApprovals();
      return p;
    }
    function executeProposal(p) {
      if (p.type === "task" && p.payload && p.payload.title) {
        var task = createTask(p.payload.title, p.payload.due || null);
        if (task) {
          tasks.push(task); save("kano_tasks", tasks);
          renderTasks(); renderDashboard();
          if (task.due && task.due > Date.now() && opts.scheduleNotification) {
            opts.scheduleNotification(task).then(function (msg) {
              if ($("approvalStatus")) $("approvalStatus").textContent = msg || "";
            });
          }
        }
      }
      // "info" proposals are acknowledge-only — approving just logs them.
    }
    function renderApprovals() {
      var box = $("approvalList"); if (!box) return;
      box.innerHTML = "";
      var pending = pendingProposals(approvals);
      var badge = $("approvalCount");
      if (badge) badge.textContent = pending.length ? " (" + pending.length + ")" : "";
      if (!pending.length) {
        box.appendChild(el("p", "hint", L("مفيش حاجة مستنية موافقتك — لما أقترح مهمة أو تذكير هتلاقيه هنا الأول 🛎",
          "Nothing waiting for your approval 🛎")));
      }
      pending.forEach(function (p) {
        var card = el("div", "agent-card approval-card");
        card.appendChild(el("strong", null, "🛎 " + p.title));
        if (p.detail) card.appendChild(el("p", "hint", p.detail));
        if (p.payload && p.payload.due) {
          card.appendChild(el("p", "hint", L("الموعد: ", "Due: ") + fmt(p.payload.due)));
        }
        card.appendChild(el("p", "hint small", fmt(p.createdAt)));
        var row = el("div", "vibe-actions");
        var ok = el("button", "primary", L("✅ وافق ونفّذ", "✅ Approve"));
        ok.addEventListener("click", function () {
          var r = decideProposal(approvals, approvalsLog, p.id, true);
          approvals = r.pending; approvalsLog = r.log; saveApprovals();
          if (r.proposal) executeProposal(r.proposal);
          if ($("approvalStatus")) $("approvalStatus").textContent =
            L("اتنفذت ✅ — هتلاقيها في المهام تحت.", "Done ✅");
          renderApprovals();
        });
        var no = el("button", null, L("✕ ارفض", "✕ Reject"));
        no.addEventListener("click", function () {
          var r = decideProposal(approvals, approvalsLog, p.id, false);
          approvals = r.pending; approvalsLog = r.log; saveApprovals();
          if ($("approvalStatus")) $("approvalStatus").textContent =
            L("اترفضت ومش هتتنفذ.", "Rejected — not executed.");
          renderApprovals();
        });
        row.append(ok, no); card.appendChild(row); box.appendChild(card);
      });
      var logBox = $("approvalLog");
      if (logBox) {
        logBox.innerHTML = "";
        approvalsLog.slice(0, 8).forEach(function (p) {
          logBox.appendChild(el("div", "agent-row",
            (p.status === "approved" ? "✅ " : "✕ ") + p.title + " — " + fmt(p.decidedAt)));
        });
      }
    }
    if ($("approvalDemoBtn")) $("approvalDemoBtn").addEventListener("click", function () {
      propose("task", L("مهمة مقترحة: أبعت البوستر لعادل", "Proposed task: send the poster to Adel"),
        L("دي تجربة لصندوق الموافقات — وافق عشان تتحول لمهمة حقيقية، أو ارفض ومش هيحصل حاجة.",
          "Approvals demo — approve to turn it into a real task, or reject and nothing happens."),
        { title: L("أبعت البوستر لعادل", "Send the poster to Adel"), due: null });
      if ($("approvalStatus")) $("approvalStatus").textContent =
        L("وصل اقتراح جديد فوق 👆", "New proposal above 👆");
    });

    // ----- device context (v3.8) -----
    // Web APIs only. Location/clipboard are read ONLY on Ahmed's explicit
    // tap, and reach the chat only while the share toggle is on.
    var batteryState = null;
    function currentDeviceCtx() {
      var tz = "";
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { /* old WebView */ }
      return {
        now: Date.now(), timeZone: tz,
        online: typeof navigator !== "undefined" ? navigator.onLine : null,
        battery: batteryState,
        location: devicePrefs.share ? devicePrefs.location : null,
        clipboard: devicePrefs.share ? devicePrefs.clipboard : null,
      };
    }
    function renderDevice() {
      var box = $("deviceCtxBox"); if (!box) return;
      var view = currentDeviceCtx();
      view.location = devicePrefs.location; // panel always shows what was fetched
      view.clipboard = devicePrefs.clipboard;
      box.textContent = formatDeviceContext(view, lang());
      var toggle = $("deviceShareToggle");
      if (toggle) toggle.checked = !!devicePrefs.share;
    }
    function deviceStatus(msg) { if ($("deviceStatus")) $("deviceStatus").textContent = msg; }
    if ($("deviceShareToggle")) $("deviceShareToggle").addEventListener("change", function (e) {
      devicePrefs.share = !!e.target.checked;
      save("kano_device_ctx", devicePrefs); renderDevice();
      deviceStatus(devicePrefs.share
        ? L("السياق هيتبعت مع الشات (الوقت/النت/البطارية + الموقع والحافظة لو جبتهم).",
            "Context will be shared with chat.")
        : L("السياق مش هيتبعت مع الشات.", "Context sharing off."));
    });
    if ($("deviceLocationBtn")) $("deviceLocationBtn").addEventListener("click", function () {
      if (!navigator.geolocation) {
        deviceStatus(L("الموقع مش مدعوم على الجهاز ده.", "Geolocation not supported here."));
        return;
      }
      deviceStatus(L("بجيب الموقع…", "Getting location…"));
      navigator.geolocation.getCurrentPosition(function (pos) {
        devicePrefs.location = { lat: pos.coords.latitude, lon: pos.coords.longitude,
          accuracy: pos.coords.accuracy, at: Date.now() };
        save("kano_device_ctx", devicePrefs); renderDevice();
        deviceStatus(L("اتجاب الموقع 📍 — هيتبعت مع الشات بس لو التبديل شغال.",
          "Location fetched 📍 — shared only while the toggle is on."));
      }, function (err) {
        deviceStatus(L("الموقع اترفض أو مش متاح (" + (err && err.message ? err.message : "denied") + ") — مفيش مشكلة، كمل عادي.",
          "Location denied/unavailable — no problem."));
      }, { timeout: 10000, maximumAge: 300000 });
    });
    if ($("deviceClipboardBtn")) $("deviceClipboardBtn").addEventListener("click", function () {
      if (!navigator.clipboard || !navigator.clipboard.readText) {
        deviceStatus(L("قراءة الحافظة مش مدعومة هنا — الصق النص في الشات بدل كده.",
          "Clipboard read not supported here — paste into chat instead."));
        return;
      }
      navigator.clipboard.readText().then(function (txt) {
        devicePrefs.clipboard = String(txt || "").slice(0, 500) || null;
        save("kano_device_ctx", devicePrefs); renderDevice();
        deviceStatus(devicePrefs.clipboard
          ? L("قريت الحافظة 📋 — هتتبعت مع الشات بس لو التبديل شغال.", "Clipboard read 📋")
          : L("الحافظة فاضية.", "Clipboard is empty."));
      }).catch(function () {
        deviceStatus(L("الحافظة اترفضت — اسمح بيها من إعدادات المتصفح/التطبيق لو عايز.",
          "Clipboard permission denied."));
      });
    });
    if (typeof navigator !== "undefined" && navigator.getBattery) {
      navigator.getBattery().then(function (b) {
        function upd() { batteryState = { level: b.level, charging: b.charging }; renderDevice(); }
        b.addEventListener("levelchange", upd);
        b.addEventListener("chargingchange", upd);
        upd();
      }).catch(function () { /* battery API blocked — panel just omits it */ });
    }
    if (typeof window !== "undefined" && window.addEventListener) {
      window.addEventListener("online", renderDevice);
      window.addEventListener("offline", renderDevice);
    }

    // ----- voice (Web Speech STT/TTS) -----
    var sttLang = load("kano_stt_lang", "ar-EG");
    function renderVoice() {
      if ($("sttLangBtn")) $("sttLangBtn").textContent = sttLang === "ar-EG" ? "🎤 عربي" : "🎤 EN";
      if ($("ttsToggleBtn")) $("ttsToggleBtn").textContent =
        (opts.isVoiceOn && opts.isVoiceOn() ? "🔊 " : "🔇 ") + L("قراءة الردود", "Read replies");
    }
    if ($("sttLangBtn")) $("sttLangBtn").addEventListener("click", function () {
      sttLang = sttLang === "ar-EG" ? "en-US" : "ar-EG"; save("kano_stt_lang", sttLang); renderVoice();
    });
    if ($("ttsToggleBtn")) $("ttsToggleBtn").addEventListener("click", function () {
      if (!ttsSupported(window)) { $("voiceStatus").textContent = L("قراءة الصوت مش مدعومة على الجهاز ده.", "TTS not supported here."); return; }
      if (opts.toggleVoice) opts.toggleVoice(); renderVoice();
    });
    if ($("sttBtn")) $("sttBtn").addEventListener("click", function () {
      if (!sttSupported(window)) {
        $("voiceStatus").textContent = L("التعرف على الصوت مش مدعوم هنا (أندرويد WebView غالبًا) — استخدم زرار التسجيل 🎙 اللي بيفرّغ بمفتاح Gemini.",
          "Speech recognition not supported here — use the 🎙 recorder (Gemini key).");
        return;
      }
      var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
      var rec = new Rec(); rec.lang = sttLang; rec.interimResults = true;
      $("voiceStatus").textContent = L("بسمعك… اتكلم 🎤", "Listening… 🎤");
      rec.onresult = function (ev) {
        var txt = "";
        for (var i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
        if ($("chatInput")) $("chatInput").value = txt;
      };
      rec.onerror = function (ev) { $("voiceStatus").textContent = L("الصوت وقف: ", "Voice error: ") + (ev.error || ""); };
      rec.onend = function () { if ($("voiceStatus").textContent.indexOf("بسمعك") !== -1 || $("voiceStatus").textContent.indexOf("Listening") !== -1) $("voiceStatus").textContent = ""; };
      try { rec.start(); } catch (e) { $("voiceStatus").textContent = String(e.message || e); }
    });

    function refreshAll() {
      fillPresetSelect("presetCamera", "camera"); fillPresetSelect("presetLighting", "lighting");
      fillPresetSelect("presetEmotion", "emotion"); fillPresetSelect("presetLens", "lens");
      refreshCompiled(); renderDashboard(); renderTasks(); renderNotes();
      renderStoryboard(); renderProjects(); renderVoice();
      renderApprovals(); renderDevice();
    }
    // First run: one welcome proposal so the inbox isn't a mystery.
    try {
      if (localStorage.getItem("kano_approvals") === null
          && localStorage.getItem("kano_approvals_log") === null) {
        propose("info", L("أهلًا بيك في صندوق الموافقات 🛎", "Welcome to the approvals inbox 🛎"),
          L("من هنا هتشوف أي حاجة أقترحها قبل ما تتنفذ — مهمة، تذكير، أي إجراء. وافق أو ارفض، والقرار قرارك دايمًا. دوس «وافق» عشان تقفل الرسالة دي.",
            "Proposed actions wait here for your OK before anything runs. Approve to dismiss this."),
          {});
      }
    } catch (e) { /* storage blocked — skip seed */ }
    refreshAll();
    // Hooks for app.js
    window.__agentRefresh = refreshAll;
    window.__agentCompiledPrompt = currentCompiled;
    window.__agentOnImage = function (url, prompt) { lastImage = { url: url, prompt: prompt }; };
    window.__agentMemoryContext = function () { return memoryContext(load("kano_notes", [])); };
    window.__agentRenderVoice = renderVoice;
    // v3.8: chat can propose actions into the approvals inbox, and the
    // device-context summary joins the system prompt only when shared.
    window.__agentPropose = propose;
    window.__agentPendingApprovals = function () { return pendingProposals(approvals).length; };
    window.__agentDeviceContext = function () {
      if (!devicePrefs.share) return "";
      return formatDeviceContext(currentDeviceCtx(), lang());
    };
    return { refresh: refreshAll };
  }

  return api;
});
