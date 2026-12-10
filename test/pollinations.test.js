// Harness: loads the real www/index.html + www/app.js in jsdom and drives
// the v3.5 Pollinations image flow end to end. Stubs: fetch (Pollinations
// only — the chat/Gemini paths are not touched here), URL.createObjectURL.
// Uses fake-indexeddb for the real IDB code path, like voicenotes.test.js.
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

// mode: "ok" | "rateLimited" | "serverError" — controls the stubbed
// Pollinations response. fetchCalls + lastPollinationsUrl record what the
// app asked for.
function makePage({ withKeys, mode }) {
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
  let lastPollinationsUrl = null;

  // --- stubs, installed before app.js runs ---
  w.indexedDB = indexedDB;
  w.IDBKeyRange = IDBKeyRange;
  w.alert = () => {};
  let blobN = 0;
  w.URL.createObjectURL = (b) => "blob:fake-" + (++blobN);
  w.URL.revokeObjectURL = () => {};
  w.fetch = async (url) => {
    fetchCalls++;
    if (String(url).includes("image.pollinations.ai")) {
      lastPollinationsUrl = String(url);
      if (mode === "rateLimited") {
        return { ok: false, status: 429, text: async () => "Too Many Requests" };
      }
      if (mode === "serverError") {
        return { ok: false, status: 500, text: async () => "boom" };
      }
      return {
        ok: true, status: 200,
        blob: async () => new w.Blob(["fake-jpeg-bytes"], { type: "image/jpeg" }),
      };
    }
    // Anything else (chat/Gemini) is out of scope here — refuse loudly so a
    // stray call cannot pass silently.
    throw new Error("unexpected fetch: " + url);
  };

  // Settings before app.js loads (loadSettings reads localStorage at startup).
  w.localStorage.setItem("sabry_settings", JSON.stringify({
    provider: "gemini",
    key: withKeys ? "FAKE-GEMINI-KEY" : "",
    openaiKey: withKeys ? "FAKE-OPENAI-KEY" : "",
    lang: "en", voiceOn: false, name: "Non Human", userName: "Ahmed",
  }));
  w.eval(appJs);
  return { dom, w, errors, get fetchCalls() { return fetchCalls; }, get lastPollinationsUrl() { return lastPollinationsUrl; } };
}

async function generate(w, prompt) {
  w.document.getElementById("imgPrompt").value = prompt;
  w.document.getElementById("imgGenBtn").click();
  await sleep(300);
}

(async () => {
  // ===== Scenario 1: no image keys — Pollinations is the default =====
  const p1 = makePage({ withKeys: false, mode: "ok" });
  const w1 = p1.w;
  check("page loads without JS errors", p1.errors.length === 0, p1.errors.join(" | ").slice(0, 300));
  check("no keys: image model defaults to Pollinations",
    w1.document.getElementById("imgModel").value === "pollinations",
    "value=" + w1.document.getElementById("imgModel").value);

  await generate(w1, "a red cat sitting on the moon");
  check("success: one fetch to Pollinations", p1.fetchCalls === 1 && !!p1.lastPollinationsUrl, "calls=" + p1.fetchCalls);
  check("success: URL uses model=flux",
    !!p1.lastPollinationsUrl && p1.lastPollinationsUrl.includes("model=flux"),
    p1.lastPollinationsUrl);
  check("success: URL carries the prompt",
    !!p1.lastPollinationsUrl && p1.lastPollinationsUrl.includes(encodeURIComponent("a red cat sitting on the moon")),
    p1.lastPollinationsUrl);
  const imgs1 = w1.document.querySelectorAll("#imgResult img");
  check("success: generated <img> renders", imgs1.length === 1, "found " + imgs1.length);
  check("success: <img> src is the fetched blob URL",
    imgs1.length === 1 && imgs1[0].src.startsWith("blob:fake-"), imgs1.length ? imgs1[0].src : "none");
  check("success: status is the Pollinations done message",
    w1.document.getElementById("imgStatus").textContent.includes("Pollinations"),
    w1.document.getElementById("imgStatus").textContent);

  // ===== Scenario 2: free rate limit (429) — clear message, no image =====
  const p2 = makePage({ withKeys: false, mode: "rateLimited" });
  const w2 = p2.w;
  check("429 page loads without JS errors", p2.errors.length === 0, p2.errors.join(" | ").slice(0, 300));
  await generate(w2, "a blue dog");
  check("429: status tells the user to wait",
    w2.document.getElementById("imgStatus").textContent.includes("45"),
    w2.document.getElementById("imgStatus").textContent);
  check("429: no image rendered",
    w2.document.querySelectorAll("#imgResult img").length === 0);

  // Arabic wording of the same message.
  const p2ar = makePage({ withKeys: false, mode: "rateLimited" });
  const w2ar = p2ar.w;
  // Switch language through the real Settings control (the app's settings
  // object lives inside the eval scope, so drive it via the UI instead).
  const langSel = w2ar.document.getElementById("setLang");
  langSel.value = "ar";
  langSel.dispatchEvent(new w2ar.Event("change", { bubbles: true }));
  await generate(w2ar, "كلب أزرق");
  check("429 (ar): status is Arabic and mentions waiting",
    /استنى|شوية/.test(w2ar.document.getElementById("imgStatus").textContent),
    w2ar.document.getElementById("imgStatus").textContent);

  // ===== Scenario 3: generic server error (500) — Failed, no crash =====
  const p3 = makePage({ withKeys: false, mode: "serverError" });
  const w3 = p3.w;
  await generate(w3, "a green bird");
  check("500: status shows Failed",
    w3.document.getElementById("imgStatus").textContent.startsWith("Failed:"),
    w3.document.getElementById("imgStatus").textContent);
  check("500: no image rendered",
    w3.document.querySelectorAll("#imgResult img").length === 0);

  // ===== Scenario 4: keys present — other providers still intact =====
  // (The picker keeps the user's choice; the Nano Banana and GPT Image
  // branches are unchanged — verified by source inspection below.)
  const src = fs.readFileSync(APP + "/app.js", "utf8");
  check("Nano Banana branch still present",
    src.includes('if (model === "nanobanana")') && src.includes("NANO_BANANA_MODEL"));
  check("GPT Image branch still present",
    src.includes('if (model === "gptimage")') && src.includes("gpt-image-1"));
  check("version bumped to 3.5.0",
    src.includes("Version 3.5.0") && src.includes("الإصدار 3.5.0"));
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "package.json"), "utf8"));
  check("package.json version is 3.5.0", pkg.version === "3.5.0", "version=" + pkg.version);

  console.log("\n" + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("HARNESS CRASH:", e); process.exit(2); });
