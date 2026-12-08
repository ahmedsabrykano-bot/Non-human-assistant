// Harness: loads the real www/index.html + www/app.js in jsdom and drives the
// v3.3 voice-note flow end to end. Stubs: MediaRecorder, getUserMedia, fetch
// (Gemini), URL.createObjectURL. Uses fake-indexeddb for the real IDB code path.
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");
const { indexedDB, IDBKeyRange } = require("fake-indexeddb");

const path = require("path");
const APP = path.join(__dirname, "..", "www");
const html = fs.readFileSync(APP + "/index.html", "utf8");
const appJs = fs.readFileSync(APP + "/app.js", "utf8");

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log("PASS  " + name); }
  else { fail++; console.log("FAIL  " + name + (extra ? " — " + extra : "")); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makePage({ withKey }) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => errors.push("jsdomError: " + (e.detail || e.message || e)));
  vc.on("error", (e) => errors.push("console.error: " + e));
  const dom = new JSDOM(html, {
    url: "https://localhost/",
    runScripts: "dangerously",
    pretendToBeVisual: true,
    virtualConsole: vc,
  });
  const w = dom.window;
  let fetchCalls = 0;

  // --- stubs, installed before app.js runs ---
  w.indexedDB = indexedDB;
  w.IDBKeyRange = IDBKeyRange;
  w.alert = () => {};
  let blobN = 0;
  let lastBlobArg = null;
  w.URL.createObjectURL = (b) => { lastBlobArg = b; return "blob:fake-" + (++blobN); };
  w.URL.revokeObjectURL = () => {};
  w.fetch = async (url, opts) => {
    fetchCalls++;
    if (String(url).includes("/chat/completions")) {
      // callChat expects OpenAI-compatible shape.
      const text = "أهلا بيك، أنا Non Human";
      return {
        ok: true, status: 200,
        json: async () => ({ choices: [{ message: { content: text } }] }),
        text: async () => JSON.stringify({ choices: [{ message: { content: text } }] }),
      };
    }
    // geminiGenerateContent (:generateContent) expects Gemini candidates shape.
    const body = JSON.parse(opts.body || "{}");
    const parts = (body.contents && body.contents[0] && body.contents[0].parts) || [];
    const isTranscribe = parts.some((p) => typeof p.text === "string" && p.text.includes("Transcribe this audio"));
    const text = isTranscribe ? "ازيك يا أحمد" : "أهلا بيك، أنا Non Human";
    return {
      ok: true, status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
      text: async () => JSON.stringify({ candidates: [{ content: { parts: [{ text }] } }] }),
    };
  };
  class FakeMediaRecorder {
    static isTypeSupported() { return true; }
    constructor(stream, opts) {
      this.stream = stream;
      this.mimeType = (opts && opts.mimeType) || "audio/webm";
      this.state = "inactive";
      this.ondataavailable = null;
      this.onstop = null;
    }
    start() { this.state = "recording"; }
    stop() {
      this.state = "inactive";
      const blob = new w.Blob(["fake-audio-bytes"], { type: this.mimeType });
      setTimeout(() => {
        if (this.ondataavailable) this.ondataavailable({ data: blob });
        if (this.onstop) this.onstop();
      }, 10);
    }
  }
  w.MediaRecorder = FakeMediaRecorder;
  w.navigator.mediaDevices = {
    getUserMedia: async () => ({ getTracks: () => [{ stop() {} }] }),
  };

  // Settings before app.js loads (loadSettings reads localStorage at startup).
  w.localStorage.setItem("sabry_settings", JSON.stringify({
    provider: "gemini", key: withKey ? "FAKE-KEY" : "", lang: "en",
    voiceOn: false, name: "Non Human", userName: "Ahmed",
  }));
  w.eval(appJs);
  return { dom, w, errors, get fetchCalls() { return fetchCalls; }, get lastBlobArg() { return lastBlobArg; } };
}

async function recordVoiceNote(w) {
  w.document.getElementById("voiceNoteBtn").click();
  await sleep(50);
  w.document.getElementById("voiceNoteBtn").click();
  await sleep(600); // stop -> save -> transcribe -> sendMessage -> stubbed fetch
}

(async () => {
  // ===== Scenario 1: with Gemini key — record, transcribe, reply =====
  const p1 = makePage({ withKey: true });
  const { w } = p1;
  check("page loads without JS errors", p1.errors.length === 0, p1.errors.join(" | ").slice(0, 300));
  check("voiceNoteBtn exists", !!w.document.getElementById("voiceNoteBtn"));

  w.document.getElementById("voiceNoteBtn").click();
  await sleep(50);
  check("recording state: button .listening", w.document.getElementById("voiceNoteBtn").classList.contains("listening"));
  check("recording state: status text", w.document.getElementById("statusLine").textContent.includes("Recording voice note"), w.document.getElementById("statusLine").textContent);
  w.document.getElementById("voiceNoteBtn").click();
  await sleep(700);

  const audios = w.document.querySelectorAll("#chatLog audio.vn-audio");
  check("voice note renders an <audio> player", audios.length === 1, "found " + audios.length);
  check("audio src is a blob URL", audios.length === 1 && audios[0].src.startsWith("blob:fake-"), audios.length ? audios[0].src : "none");
  const hist = JSON.parse(w.localStorage.getItem("sabry_chat") || "[]");
  const vnEntry = hist.find((m) => m.voice);
  check("history entry carries voice meta", !!vnEntry && typeof vnEntry.voice.dur === "number" && vnEntry.voice.id.startsWith("vn_"), JSON.stringify(vnEntry && vnEntry.voice));
  check("transcription became the message text", !!vnEntry && vnEntry.content === "ازيك يا أحمد", vnEntry && vnEntry.content);
  check("assistant replied to the voice note", hist.some((m) => m.role === "assistant" && m.content.includes("أهلا بيك")), hist.map((m) => m.role + ":" + (m.content || "").slice(0, 20)).join(" | "));
  check("fetch was used (transcribe + chat)", p1.fetchCalls >= 2, "calls=" + p1.fetchCalls);

  // IndexedDB really holds the blob? Check in-page (same realm as the app).
  const idbBlob = await w.loadVoiceNote(vnEntry.voice.id);
  check("audio blob stored in IndexedDB", !!idbBlob && idbBlob.size > 0, idbBlob ? "size=" + idbBlob.size : "missing");

  // Reload simulation: wipe the log, re-render from stored history, audio must come back.
  w.document.getElementById("chatLog").innerHTML = "";
  w.renderHistory();
  await sleep(300);
  const audios2 = w.document.querySelectorAll("#chatLog audio.vn-audio");
  check("after re-render, audio player returns", audios2.length === 1, "found " + audios2.length);
  check("after re-render, audio src rehydrated from IDB", audios2.length === 1 && audios2[0].src.startsWith("blob:fake-"), audios2.length ? audios2[0].src : "none");
  check("rehydration passed a real Blob to createObjectURL", !!p1.lastBlobArg && typeof p1.lastBlobArg.size === "number" && p1.lastBlobArg.size > 0, p1.lastBlobArg ? "size=" + p1.lastBlobArg.size : "null");

  // ===== Scenario 2: no Gemini key — note saved + playable, no fetch =====
  const p2 = makePage({ withKey: false });
  const w2 = p2.w;
  check("no-key page loads without JS errors", p2.errors.length === 0, p2.errors.join(" | ").slice(0, 300));
  await recordVoiceNote(w2);
  const hist2 = JSON.parse(w2.localStorage.getItem("sabry_chat") || "[]");
  const vn2 = hist2.find((m) => m.voice);
  check("no-key: voice note still saved in history", !!vn2, JSON.stringify(hist2.map((m) => m.role)));
  // The no-key hint is ephemeral by design (same as mic.needKey): shown in the
  // chat log, not saved to history. Check the rendered log instead.
  check("no-key: assistant explains key needed", w2.document.getElementById("chatLog").textContent.includes("Gemini key"), w2.document.getElementById("chatLog").textContent.slice(0, 200));
  check("no-key: zero fetch calls", p2.fetchCalls === 0, "calls=" + p2.fetchCalls);
  const audios3 = w2.document.querySelectorAll("#chatLog audio.vn-audio");
  check("no-key: audio player renders", audios3.length === 1, "found " + audios3.length);

  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("HARNESS CRASH:", e); process.exit(2); });
