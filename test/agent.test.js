// Kano Agent (v3.7) tests: pure logic from www/agent.js in Node, plus a
// jsdom boot of index.html + vibe.js + agent.js + app.js proving the Kano
// tab, dashboard, presets and voice row wire up without errors.
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const Agent = require("../www/agent.js");

let pass = 0, fail = 0;
function check(name, fn) {
  try { fn(); pass++; console.log("PASS  " + name); }
  catch (e) { fail++; console.log("FAIL  " + name + " — " + e.message); }
}
async function checkAsync(name, fn) {
  try { await fn(); pass++; console.log("PASS  " + name); }
  catch (e) { fail++; console.log("FAIL  " + name + " — " + e.message); }
}

// ---------- tasks ----------
check("tasks: create validates title, defaults", () => {
  assert.strictEqual(Agent.createTask("  "), null);
  const t = Agent.createTask("ابعت البوستر", 123456);
  assert.strictEqual(t.title, "ابعت البوستر");
  assert.strictEqual(t.due, 123456);
  assert.strictEqual(t.done, false);
});
check("tasks: sort open-first by due, undated last", () => {
  const now = Date.now();
  const a = Agent.createTask("later", now + 7200e3);
  const b = Agent.createTask("soon", now + 3600e3);
  const c = Agent.createTask("undated", null);
  const d = Agent.createTask("done-soon", now + 60e3); d.done = true;
  const sorted = Agent.sortTasks([a, c, d, b]).map((t) => t.title);
  assert.deepStrictEqual(sorted, ["soon", "later", "undated", "done-soon"]);
});
check("tasks: dueToday includes overdue, excludes done/tomorrow", () => {
  const now = new Date(); now.setHours(12, 0, 0, 0);
  const today = Agent.createTask("today", now.getTime() + 3600e3);
  const overdue = Agent.createTask("overdue", now.getTime() - 86400e3);
  const tomorrow = Agent.createTask("tomorrow", now.getTime() + 86400e3);
  const doneToday = Agent.createTask("done", now.getTime()); doneToday.done = true;
  const titles = Agent.dueToday([today, overdue, tomorrow, doneToday], now.getTime()).map((t) => t.title);
  assert.deepStrictEqual(titles, ["overdue", "today"]);
});
check("tasks: toggle/update/remove", () => {
  let tasks = [Agent.createTask("a", null), Agent.createTask("b", null)];
  Agent.toggleTask(tasks, tasks[0].id);
  assert.strictEqual(tasks[0].done, true);
  Agent.updateTask(tasks, tasks[1].id, { title: "b2", due: 999 });
  assert.strictEqual(tasks[1].title, "b2");
  assert.strictEqual(tasks[1].due, 999);
  tasks = Agent.removeTask(tasks, tasks[0].id);
  assert.strictEqual(tasks.length, 1);
});
check("greeting: by time of day, ar/en, with name", () => {
  assert.ok(Agent.greeting(9, "ar", "أحمد").includes("صباح الخير يا أحمد"));
  assert.ok(Agent.greeting(20, "ar").includes("مساء الخير"));
  assert.ok(Agent.greeting(9, "en", "Ahmed").includes("Good morning, Ahmed"));
});

// ---------- memory notes ----------
check("notes: create/search/pin sort/context", () => {
  const n1 = Agent.createNote("اللينوفو", "سيرفر البيت 24/7");
  const n2 = Agent.createNote("بوستر", "خان شيماء 17-18 ديسمبر");
  assert.strictEqual(Agent.createNote("", ""), null);
  assert.strictEqual(Agent.searchNotes([n1, n2], "خان").length, 1);
  assert.strictEqual(Agent.searchNotes([n1, n2], "").length, 2);
  Agent.togglePin([n1, n2], n2.id);
  assert.strictEqual(Agent.sortNotes([n1, n2])[0].id, n2.id, "pinned first");
  const ctx = Agent.memoryContext([n1, n2]);
  assert.ok(ctx.indexOf("بوستر") < ctx.indexOf("اللينوفو"), "context pinned-first");
  assert.ok(ctx.includes("سيرفر البيت"));
  assert.strictEqual(Agent.memoryContext([]), "");
});
check("notes: update/remove", () => {
  let notes = [Agent.createNote("a", "1")];
  Agent.updateNote(notes, notes[0].id, { body: "2" });
  assert.strictEqual(notes[0].body, "2");
  notes = Agent.removeNote(notes, notes[0].id);
  assert.strictEqual(notes.length, 0);
});

// ---------- prompt compiler + presets ----------
check("presets: 8-12 per group with ar/en labels", () => {
  for (const g of ["camera", "lighting", "emotion", "lens"]) {
    assert.ok(Agent.PRESETS[g].length >= 8 && Agent.PRESETS[g].length <= 12, g);
    for (const p of Agent.PRESETS[g]) assert.ok(p.id && p.name_ar && p.name_en && p.prompt, g + "/" + p.id);
  }
});
check("compileImagePrompt: subject+style+presets, dedupe, empty-safe", () => {
  const out = Agent.compileImagePrompt({
    subject: "old Cairo alley", style: "cinematic, photorealistic",
    camera: "slow-push-in", lighting: "moonlight", emotion: "sadness", lens: "portrait-85",
  });
  assert.ok(out.startsWith("old Cairo alley, cinematic"));
  assert.ok(out.includes("pushes in"));
  assert.ok(out.includes("moonlight"));
  assert.ok(out.includes("85mm"));
  assert.strictEqual(Agent.compileImagePrompt({}), "");
  assert.strictEqual(Agent.compileImagePrompt({ subject: "x", style: "x" }), "x");
  assert.strictEqual(Agent.compileImagePrompt({ subject: "x", camera: "unknown-id" }), "x, unknown-id");
});

// ---------- storyboard ----------
check("storyboard: idea sentences -> shot list", () => {
  const sb = Agent.generateStoryboard("راجل ماشي في شارع ضلمة. بيسمع صوت وراه؟ بيجري ويلاقي باب مفتوح.", 6);
  assert.strictEqual(sb.shots.length, 6);
  assert.strictEqual(sb.shots[0].description, "راجل ماشي في شارع ضلمة");
  assert.ok(sb.shots[0].shotType.includes("تأسيسية"));
  assert.ok(sb.shots[5].shotType.includes("أخيرة"));
  for (const s of sb.shots) {
    assert.ok(s.camera && s.cameraId && s.dialogue && s.duration > 0);
    assert.ok(s.imagePrompt.includes(s.description));
  }
  assert.strictEqual(sb.totalDuration, sb.shots.reduce((a, s) => a + s.duration, 0));
  const txt = Agent.storyboardToText(sb);
  assert.ok(txt.includes("لقطة 1") && txt.includes("برومبت صورة"));
  assert.strictEqual(Agent.generateStoryboard("", 3).shots.length, 3);
  assert.strictEqual(Agent.generateStoryboard("x", 99).shots.length, 30, "count capped");
});

// ---------- projects ----------
check("projects: create/addCreation/export-import roundtrip", () => {
  const p = Agent.createProject("عشر ليالي");
  assert.strictEqual(Agent.createProject(" "), null);
  Agent.addCreation(p, { type: "image", title: "بوستر", url: "https://x/y.jpg", prompt: "alley" });
  Agent.addCreation(p, { type: "storyboard", title: "حلقة 1", text: "لقطة 1…" });
  assert.strictEqual(p.creations.length, 2);
  assert.strictEqual(p.creations[0].type, "storyboard", "newest first");
  const json = Agent.exportProjects([p]);
  const back = Agent.importProjects(json);
  assert.strictEqual(back.length, 1);
  assert.strictEqual(back[0].name, "عشر ليالي");
  assert.strictEqual(back[0].creations.length, 2);
  assert.strictEqual(back[0].creations[1].url, "https://x/y.jpg");
  assert.throws(() => Agent.importProjects('{"nope":1}'));
  assert.strictEqual(Agent.importProjects('[{"name":"a"},{"bad":1}]').length, 1);
});
check("voice support checks are honest", () => {
  assert.strictEqual(Agent.sttSupported({}), false);
  assert.strictEqual(Agent.sttSupported({ webkitSpeechRecognition: function () {} }), true);
  assert.strictEqual(Agent.ttsSupported({}), false);
});

(async () => {
  await checkAsync("jsdom: page boots, Kano tab/dashboard/presets/voice wired", async () => {
    const { JSDOM, VirtualConsole } = require("jsdom");
    const { indexedDB, IDBKeyRange } = require("fake-indexeddb");
    const www = path.join(__dirname, "..", "www");
    const html = fs.readFileSync(path.join(www, "index.html"), "utf8");
    const errors = [];
    const vc = new VirtualConsole();
    vc.on("jsdomError", (e) => {
      const msg = String((e.detail && e.detail.message) || e.message || e);
      if (!/canvas|getContext|Not implemented/i.test(msg)) errors.push(msg);
    });
    vc.on("error", (e) => errors.push("console.error: " + e));
    const dom = new JSDOM(html, {
      url: "https://localhost/", runScripts: "dangerously",
      pretendToBeVisual: true, virtualConsole: vc,
    });
    const w = dom.window;
    w.indexedDB = indexedDB; w.IDBKeyRange = IDBKeyRange;
    w.alert = () => {}; w.confirm = () => true;
    w.URL.createObjectURL = () => "blob:fake"; w.URL.revokeObjectURL = () => {};
    w.fetch = async () => { throw new Error("unexpected fetch in agent test"); };
    w.localStorage.setItem("sabry_settings", JSON.stringify({
      provider: "gemini", key: "", openaiKey: "", lang: "ar",
      voiceOn: false, name: "Non Human", userName: "أحمد",
    }));
    w.eval(fs.readFileSync(path.join(www, "vibe.js"), "utf8"));
    w.eval(fs.readFileSync(path.join(www, "agent.js"), "utf8"));
    assert.ok(w.Agent && typeof w.Agent.initAgentUI === "function", "window.Agent exposed");
    w.eval(fs.readFileSync(path.join(www, "app.js"), "utf8"));

    const d = w.document;
    assert.strictEqual(d.documentElement.dir, "rtl", "Arabic RTL");
    assert.ok(d.getElementById("tab-agent").classList.contains("active"), "dashboard is home");
    for (const id of ["dashGreeting", "dashTasks", "dashProjects", "taskTitle", "taskDue",
      "taskAddBtn", "taskList", "noteTitle", "noteBody", "noteSearch", "noteList",
      "sbIdea", "sbCount", "sbGenBtn", "sbList", "projName", "projList", "projDetail",
      "presetCamera", "presetLighting", "presetEmotion", "presetLens", "compiledPrompt",
      "imgSaveBtn", "imgShareBtn", "sttBtn", "sttLangBtn", "ttsToggleBtn"]) {
      assert.ok(d.getElementById(id), "#" + id + " exists");
    }
    assert.ok(d.getElementById("dashGreeting").textContent.includes("أحمد"), "greeting uses name");
    assert.strictEqual(d.getElementById("presetCamera").options.length, 11, "10 presets + none");
    // Add a task + note through the real UI.
    d.getElementById("taskTitle").value = "مهمة اختبار";
    d.getElementById("taskAddBtn").click();
    assert.ok(d.getElementById("taskList").textContent.includes("مهمة اختبار"));
    assert.ok(JSON.parse(w.localStorage.getItem("kano_tasks")).length === 1, "task persisted");
    d.getElementById("noteTitle").value = "حقيقة";
    d.getElementById("noteBody").value = "بيحب البيانو الحزين";
    d.getElementById("noteAddBtn").click();
    assert.ok(w.__agentMemoryContext().includes("بيحب البيانو الحزين"), "note feeds chat context");
    // Storyboard through the UI + compiled prompt preview.
    d.getElementById("sbIdea").value = "راجل في شارع ضلمة. بيسمع صوت. بيجري.";
    d.getElementById("sbCount").value = "3";
    d.getElementById("sbGenBtn").click();
    assert.strictEqual(d.querySelectorAll("#sbList .agent-card").length, 3);
    d.getElementById("imgPrompt").value = "old alley";
    d.getElementById("imgPrompt").dispatchEvent(new w.Event("input", { bubbles: true }));
    d.getElementById("presetLighting").value = "moonlight";
    d.getElementById("presetLighting").dispatchEvent(new w.Event("change", { bubbles: true }));
    assert.ok(d.getElementById("compiledPrompt").textContent.includes("moonlight"));
    assert.ok(w.__agentCompiledPrompt().includes("old alley"));
    // STT unsupported in jsdom -> graceful Arabic fallback, no throw.
    d.getElementById("sttBtn").click();
    assert.ok(d.getElementById("voiceStatus").textContent.includes("مش مدعوم"));
    // Project create + quick action navigation.
    d.getElementById("projName").value = "مشروع اختبار";
    d.getElementById("projAddBtn").click();
    assert.ok(d.getElementById("projList").textContent.includes("مشروع اختبار"));
    d.querySelector('[data-quick="image"]').click();
    assert.ok(d.getElementById("tab-create").classList.contains("active"), "quick action navigates");
    assert.ok(d.querySelector('[data-i18n="settings.version"]').textContent.includes("3.7.0"));
    assert.deepStrictEqual(errors, [], "no page errors: " + errors.join(" | "));
    dom.window.close();
  });

  console.log("\nagent.test.js: " + pass + " passed, " + fail + " failed");
  if (fail) process.exit(1);
})();
