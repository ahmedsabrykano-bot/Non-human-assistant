// مساعدي — الإصدار 2.0 «Non-Human»
// شات + ذاكرة + تذكير + توليد صور + موشن فيديو محلي + GitHub — كله على موبايلك.
// العقل: Gemini أو OpenRouter أو رابط مخصص — والموديلات بتتجرب بالترتيب لحد ما واحد يرد
// (الموديلات المجانية بتتغير، فالتطبيق بيجرّب البديل تلقائيًا بدل ما يقف).
// المفتاح والذاكرة بيتحفظوا على الموبايل بس (localStorage) — مفيش سيرفر وسيط.

const $ = (id) => document.getElementById(id);

const DEFAULTS = {
  name: "مساعدي",
  userName: "",
  provider: "gemini",
  key: "",
  baseUrl: "",
  voiceOn: true,
  githubToken: "",
};

// موديلات مجانية — بتتجرب بالترتيب، أول واحد يرد يكسب
const PROVIDER_MODELS = {
  gemini: ["gemini-3.1-flash-lite-preview", "gemini-3-flash-preview", "gemini-flash-latest", "gemini-2.5-flash"],
  openrouter: ["google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", "meta-llama/llama-3.3-70b-instruct:free"],
  custom: [],
};

const PROVIDER_BASE = {
  gemini: "https://generativelanguage.googleapis.com/v1beta/openai",
  openrouter: "https://openrouter.ai/api/v1",
  custom: "",
};

const PROVIDER_KEY_URL = {
  gemini: "aistudio.google.com/apikey",
  openrouter: "openrouter.ai/keys",
  custom: "",
};

let settings = loadSettings();
let memory = loadJSON("sabry_memories", []);
let reminders = loadJSON("sabry_reminders", []);
let history = loadJSON("sabry_chat", []);

function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem("sabry_settings") || "{}") }; }
  catch { return { ...DEFAULTS }; }
}
function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || "null") || fallback; }
  catch { return fallback; }
}
function saveJSON(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

// ---------- Tabs ----------
document.querySelectorAll(".bottom-nav button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".bottom-nav button").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    btn.classList.add("active");
    $(btn.dataset.tab).classList.add("active");
  });
});

// ---------- Chat ----------
function addMsg(role, text) {
  const div = document.createElement("div");
  div.className = "msg " + role;
  div.textContent = text;
  $("chatLog").appendChild(div);
  $("chatLog").scrollTop = $("chatLog").scrollHeight;
  return div;
}
function renderHistory() {
  $("chatLog").innerHTML = "";
  if (!history.length) {
    addMsg("assistant", "أهلًا يا " + (settings.userName || "صديقي") + " 👋 أنا " + settings.name + "، مساعدك الشخصي — غير بشري، شغال ليك انت بس. اسألني أي حاجة، أو قولي «افتكر إن...» عشان أحفظها عنك.");
  } else {
    history.forEach((m) => addMsg(m.role === "user" ? "user" : "assistant", m.content));
  }
}
function speak(text) {
  if (!settings.voiceOn || !("speechSynthesis" in window)) return;
  const clean = text.replace(/[*#`_]/g, "");
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = "ar-EG";
  const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.startsWith("ar"));
  if (v) u.voice = v;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
function systemPrompt() {
  const mem = memory.map((m, i) => (i + 1) + ". " + m).join("\n");
  return "أنت " + settings.name + "، مساعد ذكاء اصطناعي شخصي لصاحبك " + (settings.userName || "المستخدم") + ". "
    + "اتكلم باللهجة المصرية، باختصار وود. رد على السؤال نفسه، ومتخترعش تفاصيل مش متأكد منها. "
    + (mem ? "\nحقائق تعرفها عن صاحبك (من ذاكرتك):\n" + mem : "\nلسه متعرفش حاجة عن صاحبك — اسأله لما يناسب.");
}

async function callChat(base, key, model, messages) {
  const res = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + key,
      ...(settings.provider === "openrouter" ? { "HTTP-Referer": "https://sabry-assistant.app", "X-Title": "Sabry Assistant" } : {}),
    },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(res.status + " " + t.slice(0, 160));
  }
  const data = await res.json();
  const out = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content || "").trim();
  if (!out) throw new Error("رد فاضي من الموديل");
  return out;
}

async function askLLM(userText) {
  const base = settings.provider === "custom" ? (settings.baseUrl || "").replace(/\/$/, "") : PROVIDER_BASE[settings.provider];
  if (!settings.key) throw new Error("مفيش مفتاح API — روح الإعدادات وحط مفتاح مجاني من " + (PROVIDER_KEY_URL[settings.provider] || "مزودك") + ".");
  if (!base) throw new Error("حط رابط الـ API المخصص في الإعدادات.");
  const models = settings.provider === "custom"
    ? [settings.model || "default"]
    : PROVIDER_MODELS[settings.provider];
  const messages = [{ role: "system", content: systemPrompt() }, ...history.slice(-20), { role: "user", content: userText }];
  const errors = [];
  for (const model of models) {
    try {
      const reply = await callChat(base, settings.key, model, messages);
      $("statusLine").textContent = "شغال عبر " + model;
      return reply;
    } catch (e) { errors.push(model + ": " + e.message); }
  }
  throw new Error("كل الموديلات المجانية رفضت دلوقتي (ممكن ضغط مؤقت). جرّب بعد شوية أو غيّر المزود من الإعدادات.\n" + errors.join("\n"));
}

async function sendMessage(text) {
  text = (text || "").trim();
  if (!text) return;
  addMsg("user", text);
  history.push({ role: "user", content: text });
  saveJSON("sabry_chat", history);
  $("chatInput").value = "";

  const memMatch = text.match(/^(افتكر|احفظ|خليك فاكر)\s*(إن|ان|أن)?\s*(.+)/);
  if (memMatch) {
    const fact = memMatch[3].trim();
    if (fact && !memory.includes(fact)) { memory.push(fact); saveJSON("sabry_memories", memory); renderMemory(); }
    const reply = "تمام، حفظتها: «" + fact + "» ✅";
    addMsg("assistant", reply);
    history.push({ role: "assistant", content: reply });
    saveJSON("sabry_chat", history);
    speak(reply);
    return;
  }

  const typing = addMsg("assistant", "بفكر...");
  typing.classList.add("typing");
  try {
    const reply = await askLLM(text);
    typing.remove();
    addMsg("assistant", reply);
    history.push({ role: "assistant", content: reply });
    saveJSON("sabry_chat", history);
    speak(reply);
  } catch (e) {
    typing.remove();
    const msg = "حصلت مشكلة: " + e.message;
    addMsg("assistant", msg);
    history.push({ role: "assistant", content: msg });
    saveJSON("sabry_chat", history);
  }
}

$("sendBtn").addEventListener("click", () => sendMessage($("chatInput").value));
$("chatInput").addEventListener("keydown", (e) => { if (e.key === "Enter") sendMessage($("chatInput").value); });

// ---------- Voice input ----------
let recog = null;
$("micBtn").addEventListener("click", () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { alert("المتصفح ده مش بيدعم الإدخال الصوتي — جرّب Chrome على أندرويد."); return; }
  if (recog) { recog.stop(); recog = null; $("micBtn").classList.remove("listening"); return; }
  recog = new SR();
  recog.lang = "ar-EG";
  recog.interimResults = false;
  recog.onresult = (e) => { sendMessage(e.results[0][0].transcript); };
  recog.onend = () => { recog = null; $("micBtn").classList.remove("listening"); };
  recog.onerror = () => { recog = null; $("micBtn").classList.remove("listening"); };
  recog.start();
  $("micBtn").classList.add("listening");
});
$("voiceToggle").addEventListener("click", () => {
  settings.voiceOn = !settings.voiceOn;
  saveJSON("sabry_settings", settings);
  $("voiceToggle").textContent = settings.voiceOn ? "🔊" : "🔇";
  if (!settings.voiceOn) speechSynthesis.cancel();
});

// ---------- Memory ----------
function renderMemory() {
  const ul = $("memoryList");
  ul.innerHTML = "";
  if (!memory.length) ul.innerHTML = "<li>لسه مفيش حقائق محفوظة.</li>";
  memory.forEach((m, i) => {
    const li = document.createElement("li");
    li.innerHTML = "<span></span><button>✕</button>";
    li.querySelector("span").textContent = m;
    li.querySelector("button").addEventListener("click", () => {
      memory.splice(i, 1); saveJSON("sabry_memories", memory); renderMemory();
    });
    ul.appendChild(li);
  });
}
$("memoryAddBtn").addEventListener("click", () => {
  const v = $("memoryInput").value.trim();
  if (!v) return;
  memory.push(v); saveJSON("sabry_memories", memory);
  $("memoryInput").value = "";
  renderMemory();
});
$("clearMemoryBtn").addEventListener("click", () => {
  if (!confirm("تمسح كل الذاكرة؟")) return;
  memory = []; saveJSON("sabry_memories", memory); renderMemory();
});

// ---------- Reminders ----------
function renderReminders() {
  const ul = $("reminderList");
  ul.innerHTML = "";
  if (!reminders.length) ul.innerHTML = "<li>مفيش تذكير حاليًا.</li>";
  reminders.forEach((r, i) => {
    const li = document.createElement("li");
    li.innerHTML = "<span></span><button>✕</button>";
    li.querySelector("span").textContent = r.text + " — " + new Date(r.time).toLocaleString("ar-EG");
    li.querySelector("button").addEventListener("click", () => {
      reminders.splice(i, 1); saveJSON("sabry_reminders", reminders); renderReminders();
    });
    ul.appendChild(li);
  });
}
$("reminderAddBtn").addEventListener("click", () => {
  const t = $("reminderText").value.trim();
  const when = $("reminderTime").value;
  if (!t || !when) { alert("اكتب التذكير واختار الوقت."); return; }
  reminders.push({ text: t, time: new Date(when).getTime(), done: false });
  saveJSON("sabry_reminders", reminders);
  $("reminderText").value = ""; $("reminderTime").value = "";
  renderReminders();
});
setInterval(() => {
  const now = Date.now();
  let changed = false;
  reminders.forEach((r) => {
    if (!r.done && r.time <= now) {
      r.done = true; changed = true;
      alert("تذكير: " + r.text);
      speak("تذكير: " + r.text);
    }
  });
  if (changed) { reminders = reminders.filter((r) => !r.done); saveJSON("sabry_reminders", reminders); renderReminders(); }
}, 20000);

// ---------- Create: images (free, no key) ----------
$("imgGenBtn").addEventListener("click", async () => {
  const prompt = $("imgPrompt").value.trim();
  if (!prompt) { alert("اكتب وصف الصورة الأول."); return; }
  const style = $("imgStyle").value;
  const full = style ? style + ", " + prompt : prompt;
  const url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(full)
    + "?width=768&height=1024&seed=" + Math.floor(Math.random() * 100000) + "&nologo=true";
  $("imgResult").innerHTML = "";
  const img = document.createElement("img");
  img.src = url;
  img.alt = prompt;
  img.style.cssText = "width:100%;border-radius:12px;margin-top:10px";
  const link = document.createElement("a");
  link.href = url;
  link.textContent = "⬇ حمّل الصورة";
  link.download = "sabry-image.jpg";
  link.target = "_blank";
  link.style.cssText = "display:block;text-align:center;margin-top:8px;color:#58a6ff";
  $("imgResult").appendChild(img);
  $("imgResult").appendChild(link);
  $("imgStatus").textContent = "اتولدت ✅ — خدمة مجانية عامة (Pollinations).";
});

// ---------- Create: motion video from stills (on-device, free) ----------
let motionImages = [];
$("motionFiles").addEventListener("change", (e) => {
  motionImages = [...e.target.files].filter((f) => f.type.startsWith("image/"));
  $("motionStatus").textContent = motionImages.length + " صورة جاهزة للموشن.";
});
$("motionBtn").addEventListener("click", async () => {
  if (motionImages.length < 1) { alert("اختار صورة واحدة على الأقل."); return; }
  const btn = $("motionBtn");
  btn.disabled = true;
  $("motionStatus").textContent = "بعمل الموشن...";
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 720; canvas.height = 1280;
    const ctx = canvas.getContext("2d");
    const stream = canvas.captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: "video/webm" });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const done = new Promise((res) => { rec.onstop = res; });
    rec.start();
    const per = 3; // ثواني لكل صورة
    for (const file of motionImages) {
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.onload = () => res(im);
        im.onerror = rej;
        im.src = URL.createObjectURL(file);
      });
      const start = performance.now();
      await new Promise((resolve) => {
        (function frame() {
          const t = (performance.now() - start) / 1000;
          if (t >= per) return resolve();
          const p = t / per;
          const zoom = 1 + 0.25 * p; // زوم بطيء
          const iw = img.width, ih = img.height;
          const scale = Math.max(canvas.width / iw, canvas.height / ih) * zoom;
          const dw = iw * scale, dh = ih * scale;
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
          requestAnimationFrame(frame);
        })();
      });
    }
    rec.stop();
    await done;
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sabry-motion.webm";
    a.textContent = "⬇ حمّل فيديو الموشن (" + motionImages.length * per + " ث)";
    a.style.cssText = "display:block;text-align:center;margin-top:8px;color:#58a6ff";
    $("motionResult").innerHTML = "";
    $("motionResult").appendChild(a);
    $("motionStatus").textContent = "جاهز ✅ — فيديو موشن من صورك، متعمل على موبايلك.";
  } catch (e) {
    $("motionStatus").textContent = "فشل: " + e.message;
  }
  btn.disabled = false;
});

// ---------- Create: AI video links ----------
document.querySelectorAll("[data-open]").forEach((b) => {
  b.addEventListener("click", () => window.open(b.dataset.open, "_blank"));
});

// ---------- GitHub ----------
async function gh(path, method, body) {
  const token = settings.githubToken;
  if (!token) throw new Error("حط توكن GitHub في الإعدادات الأول (من github.com/settings/tokens — صلاحية repo).");
  const res = await fetch("https://api.github.com" + path, {
    method: method || "GET",
    headers: { "Authorization": "Bearer " + token, "Accept": "application/vnd.github+json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error("GitHub رد " + res.status + ": " + (await res.text()).slice(0, 160));
  return res.json();
}
$("ghLoadBtn").addEventListener("click", async () => {
  $("ghStatus").textContent = "بجيب الريبو...";
  try {
    const repos = await gh("/user/repos?per_page=100&sort=updated");
    const ul = $("ghRepoList");
    ul.innerHTML = "";
    repos.forEach((r) => {
      const li = document.createElement("li");
      li.innerHTML = "<span></span>";
      li.querySelector("span").textContent = r.full_name + (r.private ? " (خاص)" : "");
      ul.appendChild(li);
    });
    $("ghStatus").textContent = repos.length + " ريبو ✅";
  } catch (e) { $("ghStatus").textContent = "مشكلة: " + e.message; }
});
$("ghCreateBtn").addEventListener("click", async () => {
  const repo = $("ghRepo").value.trim();
  const path = $("ghPath").value.trim();
  const content = $("ghContent").value;
  if (!repo || !path) { alert("اكتب اسم الريبو والمسار."); return; }
  $("ghStatus").textContent = "ببعت الملف...";
  try {
    const me = await gh("/user");
    const b64 = btoa(unescape(encodeURIComponent(content)));
    await gh("/repos/" + me.login + "/" + repo + "/contents/" + path, "PUT",
      { message: "from Sabry Assistant", content: b64 });
    $("ghStatus").textContent = "اترفع ✅ " + repo + "/" + path;
  } catch (e) { $("ghStatus").textContent = "مشكلة: " + e.message; }
});

// ---------- Settings ----------
function fillSettings() {
  $("setName").value = settings.name;
  $("setUserName").value = settings.userName;
  $("setProvider").value = settings.provider;
  $("setKey").value = settings.key;
  $("setBaseUrl").value = settings.baseUrl;
  $("setGhToken").value = settings.githubToken;
  $("assistantName").textContent = settings.name;
  $("avatarLetter").textContent = (settings.name || "م").trim()[0];
  $("voiceToggle").textContent = settings.voiceOn ? "🔊" : "🔇";
  $("keyHint").textContent = "مفتاح مجاني من " + (PROVIDER_KEY_URL[settings.provider] || "مزودك") + " — المفتاح مش بيطلع من موبايلك أبدًا.";
}
$("setProvider").addEventListener("change", fillSettings);
$("saveSettingsBtn").addEventListener("click", () => {
  settings.name = $("setName").value.trim() || "مساعدي";
  settings.userName = $("setUserName").value.trim();
  settings.provider = $("setProvider").value;
  settings.key = $("setKey").value.trim();
  settings.baseUrl = $("setBaseUrl").value.trim();
  settings.githubToken = $("setGhToken").value.trim();
  saveJSON("sabry_settings", settings);
  fillSettings();
  alert("اتحفظت ✅");
});
$("clearChatBtn").addEventListener("click", () => {
  if (!confirm("تمسح المحادثة؟")) return;
  history = []; saveJSON("sabry_chat", history); renderHistory();
});

// ---------- Boot ----------
fillSettings();
renderHistory();
renderMemory();
renderReminders();
