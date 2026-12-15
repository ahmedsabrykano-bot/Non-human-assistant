// Vibe Studio (v3.6) tests: pure logic from www/vibe.js in Node, plus a
// jsdom boot of the real index.html + vibe.js + app.js to prove the tab
// exists and init does not throw (canvas 2d is unavailable in jsdom, so
// this also covers the guarded no-ctx path).
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const Vibe = require("../www/vibe.js");

let pass = 0, fail = 0;
function check(name, fn) {
  try { fn(); pass++; console.log("PASS  " + name); }
  catch (e) { fail++; console.log("FAIL  " + name + " — " + e.message); }
}
async function checkAsync(name, fn) {
  try { await fn(); pass++; console.log("PASS  " + name); }
  catch (e) { fail++; console.log("FAIL  " + name + " — " + e.message); }
}

// ---------- parsePrompt ----------
check("parsePrompt: Arabic sad -> mazag/rain", () => {
  const p = Vibe.parsePrompt("مونولوج حزين كئيب عن الوحدة");
  assert.strictEqual(p.style, "mazag");
  assert.strictEqual(p.mood, "sad");
  assert.strictEqual(p.particleType, "rain");
  assert.strictEqual(p.musicMood, "sad");
  assert.ok(p.tempo < 1, "sad tempo is slow");
  assert.strictEqual(p.palette.accent, Vibe.STYLES.mazag.accent);
});
check("parsePrompt: English sad/gloomy -> mazag", () => {
  assert.strictEqual(Vibe.parsePrompt("a sad gloomy monologue").style, "mazag");
});
check("parsePrompt: Arabic mystery -> nonhuman rings", () => {
  const p = Vibe.parsePrompt("غموض وسر في الضلمة");
  assert.strictEqual(p.style, "nonhuman");
  assert.strictEqual(p.particleType, "rings");
  assert.strictEqual(p.palette.accent, "#E10600");
});
check("parsePrompt: non-human eye wins over sad", () => {
  const p = Vibe.parsePrompt("عين اللا-بشر حزينة");
  assert.strictEqual(p.style, "nonhuman");
  assert.strictEqual(p.mood, "nonhuman");
});
check("parsePrompt: kids Arabic + English", () => {
  assert.strictEqual(Vibe.parsePrompt("أغنية أطفال مرح ولعب").style, "kids");
  const p = Vibe.parsePrompt("fun kids song");
  assert.strictEqual(p.style, "kids");
  assert.strictEqual(p.musicMood, "kids");
  assert.ok(p.tempo > 1, "kids tempo is upbeat");
});
check("parsePrompt: cinematic + success -> cinematic gold", () => {
  assert.strictEqual(Vibe.parsePrompt("مشهد سينمائي ذهبي").style, "cinematic");
  const p = Vibe.parsePrompt("قصة نجاح وتحفيز");
  assert.strictEqual(p.style, "cinematic");
  assert.strictEqual(p.mood, "success");
  assert.strictEqual(p.palette.accent, Vibe.STYLES.cinematic.accent);
});
check("parsePrompt: empty/unknown defaults to cinematic", () => {
  for (const s of ["", null, undefined, "something else entirely"]) {
    const p = Vibe.parsePrompt(s);
    assert.strictEqual(p.style, "cinematic");
    assert.ok(p.palette.bg && p.palette.text);
  }
});

// ---------- styles / templates / aspect ----------
check("STYLES: 4 styles with bg/accent/text, nonhuman is #E10600", () => {
  assert.deepStrictEqual(Object.keys(Vibe.STYLES).sort(), ["cinematic", "kids", "mazag", "nonhuman"]);
  for (const st of Object.values(Vibe.STYLES)) {
    assert.ok(st.bg && st.bg2 && st.accent && st.text && st.particle, st.id);
  }
  assert.strictEqual(Vibe.STYLES.nonhuman.accent, "#E10600");
  assert.strictEqual(Vibe.STYLES.nonhuman.bg, "#000000");
});
check("TEMPLATES: >=4 valid editable presets", () => {
  assert.ok(Vibe.TEMPLATES.length >= 4);
  const ids = new Set();
  for (const tpl of Vibe.TEMPLATES) {
    assert.ok(tpl.id && !ids.has(tpl.id), "unique id " + tpl.id);
    ids.add(tpl.id);
    assert.ok(tpl.title && tpl.subtitle && tpl.label, tpl.id);
    assert.ok(Vibe.STYLES[tpl.style], tpl.id + " style exists");
    assert.ok([5, 10, 15].includes(tpl.duration), tpl.id + " duration");
    assert.ok(["9:16", "1:1", "16:9"].includes(tpl.aspect), tpl.id + " aspect");
    assert.ok(Vibe.MOODS[tpl.mood], tpl.id + " mood exists");
  }
});
check("aspectSize: 9:16 / 1:1 / 16:9 + default", () => {
  assert.deepStrictEqual(Vibe.aspectSize("9:16"), { width: 720, height: 1280 });
  assert.deepStrictEqual(Vibe.aspectSize("1:1"), { width: 1080, height: 1080 });
  assert.deepStrictEqual(Vibe.aspectSize("16:9"), { width: 1280, height: 720 });
  assert.deepStrictEqual(Vibe.aspectSize("bogus"), { width: 720, height: 1280 });
  const s = Vibe.aspectSize("9:16");
  assert.ok(Math.abs(s.width / s.height - 9 / 16) < 1e-9);
});

// ---------- music ----------
check("MOODS: 4 moods (+aliases) with chords/tempo/scale", () => {
  for (const name of ["sad", "mystery", "kids", "cinematic"]) {
    const m = Vibe.MOODS[name];
    assert.ok(m && m.tempo > 40 && m.tempo < 180, name + " tempo");
    assert.ok(Array.isArray(m.chords) && m.chords.length >= 3, name + " chords");
    assert.ok(Array.isArray(m.scale) && m.scale.length === 7, name + " scale");
    for (const chord of m.chords) {
      assert.ok(chord.length >= 3);
      for (const midi of chord) assert.ok(m.scale.includes(midi % 12), name + " chord note in scale");
    }
  }
  assert.strictEqual(Vibe.MOODS["sad-piano"], Vibe.MOODS.sad);
  assert.strictEqual(Vibe.MOODS["kids-upbeat"], Vibe.MOODS.kids);
});
check("generateScore: deterministic for same seed, differs for other seed", () => {
  const a = Vibe.generateScore("sad", 4, 123);
  const b = Vibe.generateScore("sad", 4, 123);
  const c = Vibe.generateScore("sad", 4, 999);
  assert.deepStrictEqual([...a], [...b]);
  assert.notDeepStrictEqual([...a], [...c]);
  assert.strictEqual(a.mood, "sad");
  assert.strictEqual(a.bars, 4);
});
check("generateScore: notes in scale/range, types, sorted, duration", () => {
  for (const name of ["sad", "mystery", "kids", "cinematic"]) {
    const mood = Vibe.MOODS[name];
    const score = Vibe.generateScore(name, 8, 42);
    assert.ok(score.length > 20, name + " has events");
    assert.ok(Math.abs(score.duration - 8 * 4 * 60 / mood.tempo) < 1e-9, name + " duration");
    const types = new Set(score.map((e) => e.type));
    for (const t of ["chord", "melody", "bass", "drum"]) assert.ok(types.has(t), name + " has " + t);
    let prev = -1;
    for (const e of score) {
      assert.ok(e.time >= prev, name + " sorted"); prev = e.time;
      assert.ok(e.time >= 0 && e.time < score.duration, name + " time in range");
      assert.ok(e.dur > 0, name + " dur > 0");
      assert.ok(e.midi >= 30 && e.midi <= 88, name + " midi range " + e.midi);
      if (e.type !== "drum") {
        assert.ok(mood.scale.includes(e.midi % 12),
          name + " " + e.type + " midi " + e.midi + " in scale");
      } else {
        assert.ok(e.drum === "kick" || e.drum === "hat", name + " drum kind");
      }
    }
  }
  // alias + clamping
  assert.strictEqual(Vibe.generateScore("sad-piano", 2, 1).mood, "sad");
  assert.strictEqual(Vibe.generateScore("kids", 999, 1).bars, 32);
});

// ---------- WAV encoding ----------
function fakeBuffer() {
  const left = new Float32Array([0, 0.5, -0.5, 1, -1, 2]); // 2 must clamp
  const right = new Float32Array([0.25, -0.25, 0, 0, 0.5, -0.5]);
  return {
    sampleRate: 44100, numberOfChannels: 2, length: 6,
    getChannelData: (i) => (i === 0 ? left : right),
  };
}
check("encodeWavBytes: RIFF/WAVE header + sizes + clamped samples", () => {
  const bytes = Vibe.encodeWavBytes(fakeBuffer());
  const str = (o, n) => Buffer.from(bytes.slice(o, o + n)).toString("ascii");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.strictEqual(str(0, 4), "RIFF");
  assert.strictEqual(str(8, 4), "WAVE");
  assert.strictEqual(str(12, 4), "fmt ");
  assert.strictEqual(str(36, 4), "data");
  assert.strictEqual(view.getUint16(20, true), 1, "PCM");
  assert.strictEqual(view.getUint16(22, true), 2, "stereo");
  assert.strictEqual(view.getUint32(24, true), 44100, "sample rate");
  assert.strictEqual(view.getUint16(34, true), 16, "16-bit");
  const dataSize = 6 * 2 * 2;
  assert.strictEqual(view.getUint32(40, true), dataSize, "data size");
  assert.strictEqual(view.getUint32(4, true), 36 + dataSize, "RIFF size");
  assert.strictEqual(bytes.length, 44 + dataSize);
  assert.strictEqual(view.getInt16(44, true), 0, "first sample L=0");
  assert.ok(view.getInt16(44 + 5 * 4, true) === 32767, "sample 2.0 clamps to full scale");
});
check("encodeWavBytes: mono {channels} shape", () => {
  const bytes = Vibe.encodeWavBytes({ sampleRate: 22050, channels: [new Float32Array(100)] });
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.strictEqual(view.getUint16(22, true), 1);
  assert.strictEqual(view.getUint32(40, true), 200);
  assert.strictEqual(bytes.length, 244);
});

// ---------- drawScene with a recording stub ctx ----------
function stubCtx() {
  const calls = [];
  const grad = { addColorStop: (...a) => calls.push(["addColorStop", ...a]) };
  const ctx = { calls };
  for (const m of ["save", "restore", "translate", "scale", "fillRect", "beginPath",
    "arc", "fill", "stroke", "moveTo", "lineTo", "fillText"]) {
    ctx[m] = (...a) => calls.push([m, ...a]);
  }
  ctx.createLinearGradient = (...a) => { calls.push(["createLinearGradient", ...a]); return grad; };
  ctx.createRadialGradient = (...a) => { calls.push(["createRadialGradient", ...a]); return grad; };
  ctx.measureText = (s) => ({ width: String(s).length * 20 });
  return ctx;
}
check("drawScene: draws text/particles and moves between t=0 and t=2", () => {
  const params = { title: "قوم من جديد", subtitle: "خطوة واحدة", style: "mazag", duration: 10, seed: 5 };
  const a = stubCtx(); Vibe.drawScene(a, 720, 1280, 0, params);
  const b = stubCtx(); Vibe.drawScene(b, 720, 1280, 2, params);
  const texts = (c) => c.calls.filter((x) => x[0] === "fillText");
  assert.ok(texts(b).length >= 3, "title words + subtitle drawn at t=2, got " + texts(b).length);
  assert.ok(texts(b).some((x) => x[1] === "قوم"), "Arabic title word drawn");
  assert.ok(b.calls.some((x) => x[0] === "stroke"), "rain strokes drawn");
  assert.ok(b.calls.some((x) => x[0] === "createLinearGradient"), "gradient bg");
  assert.notDeepStrictEqual(a.calls, b.calls, "frames differ over time (real motion)");
  // deterministic: same t, same calls
  const b2 = stubCtx(); Vibe.drawScene(b2, 720, 1280, 2, params);
  assert.deepStrictEqual(b.calls, b2.calls, "deterministic frame");
});
check("drawScene: nonhuman draws expanding rings + eye, kids draws bubbles", () => {
  const nh0 = stubCtx(); Vibe.drawScene(nh0, 720, 1280, 0.5, { title: "مكانك", style: "nonhuman", duration: 10, seed: 3 });
  const nh1 = stubCtx(); Vibe.drawScene(nh1, 720, 1280, 1.5, { title: "مكانك", style: "nonhuman", duration: 10, seed: 3 });
  const arcs = (c) => c.calls.filter((x) => x[0] === "arc");
  assert.ok(arcs(nh0).length >= 5, "rings + eye arcs");
  assert.notDeepStrictEqual(arcs(nh0), arcs(nh1), "ring radii expand over time");
  const kids = stubCtx(); Vibe.drawScene(kids, 1280, 720, 2, { title: "يلا نلعب", style: "kids", duration: 10, seed: 3 });
  assert.ok(arcs(kids).length > 20, "many bubbles");
  const cine = stubCtx(); Vibe.drawScene(cine, 1280, 720, 2, { title: "النجاح", style: "cinematic", duration: 10, seed: 3 });
  assert.ok(cine.calls.filter((x) => x[0] === "fillRect").length >= 4, "bg + glow + letterbox + vignette");
});

// ---------- mime picking / unsupported paths ----------
check("pickMimeType: prefers mp4, falls back to webm, empty if none", () => {
  assert.strictEqual(Vibe.pickMimeType({ isTypeSupported: () => true }), "video/mp4;codecs=avc1");
  assert.strictEqual(
    Vibe.pickMimeType({ isTypeSupported: (m) => m.startsWith("video/webm") }),
    "video/webm;codecs=vp9");
  assert.strictEqual(Vibe.pickMimeType({ isTypeSupported: () => false }), "");
  assert.strictEqual(Vibe.pickMimeType(null), "");
});

(async () => {
  await checkAsync("encodeWav: returns a WAV Blob in Node", async () => {
    const blob = Vibe.encodeWav(fakeBuffer());
    assert.strictEqual(blob.type, "audio/wav");
    const buf = Buffer.from(await blob.arrayBuffer());
    assert.strictEqual(buf.toString("ascii", 0, 4), "RIFF");
    assert.strictEqual(buf.length, 44 + 24);
  });
  await checkAsync("recordVideo: friendly error when unsupported (Node)", async () => {
    await assert.rejects(() => Vibe.recordVideo(null, { duration: 5 }), /مش مدعوم|not supported/);
  });
  await checkAsync("renderWav: friendly error without OfflineAudioContext (Node)", async () => {
    if (typeof OfflineAudioContext !== "undefined") return; // real browser env
    await assert.rejects(() => Vibe.renderWav(Vibe.generateScore("sad", 2, 1)), /مش مدعوم|not supported/);
  });

  await checkAsync("renderWav: schedules score on OfflineAudioContext -> WAV blob", async () => {
    // Minimal fake WebAudio graph: records that oscillators were started.
    let started = 0;
    const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const node = () => ({ connect() {}, start() { started++; }, stop() {} });
    global.OfflineAudioContext = class {
      constructor(channels, length, sampleRate) {
        this.numberOfChannels = channels; this.length = length;
        this.sampleRate = sampleRate; this.destination = {};
      }
      createGain() { return { gain: param(), connect() {} }; }
      createOscillator() { return { ...node(), type: "", frequency: param() }; }
      createBuffer(ch, len, sr) {
        const data = new Float32Array(len);
        return { numberOfChannels: ch, length: len, sampleRate: sr, getChannelData: () => data };
      }
      createBufferSource() { return { ...node(), buffer: null }; }
      createBiquadFilter() { return { type: "", frequency: param(), connect() {} }; }
      async startRendering() {
        const len = this.length, sr = this.sampleRate;
        const chans = [new Float32Array(len), new Float32Array(len)];
        return { sampleRate: sr, numberOfChannels: 2, length: len, getChannelData: (i) => chans[i] };
      }
    };
    try {
      const score = Vibe.generateScore("mystery", 4, 7);
      const blob = await Vibe.renderWav(score);
      assert.strictEqual(blob.type, "audio/wav");
      assert.ok(started > score.length, "oscillators/noise started: " + started);
      const expected = 44 + Math.ceil(44100 * (score.duration + 0.4)) * 2 * 2;
      assert.strictEqual(blob.size, expected, "WAV size matches duration");
    } finally { delete global.OfflineAudioContext; }
  });

  await checkAsync("recordVideo: MediaRecorder flow returns {blob, ext}", async () => {
    global.MediaRecorder = class {
      static isTypeSupported(m) { return m === "video/webm"; }
      constructor(stream, opts) { this.mimeType = (opts && opts.mimeType) || "video/webm"; this.state = "inactive"; }
      start() { this.state = "recording"; }
      stop() {
        this.state = "inactive";
        this.ondataavailable({ data: new Blob(["fake-video"], { type: this.mimeType }) });
        this.onstop();
      }
    };
    try {
      const ctx = stubCtx();
      const canvas = {
        width: 720, height: 1280,
        getContext: () => ctx,
        captureStream: () => ({ getTracks: () => [{ stop() {} }] }),
      };
      let progress = 0;
      const out = await Vibe.recordVideo(canvas, {
        title: "قوم", style: "mazag", duration: 1, seed: 1,
        onProgress: (f) => { progress = Math.max(progress, f); },
      });
      assert.strictEqual(out.ext, "webm");
      assert.ok(out.blob.size > 0);
      assert.ok(progress > 0.9, "progress reported to ~100%");
      assert.ok(ctx.calls.filter((c) => c[0] === "fillText").length > 0, "frames were drawn");
    } finally { delete global.MediaRecorder; }
  });

  // ---------- jsdom: real page boots with the Vibe tab ----------
  await checkAsync("jsdom: index+vibe+app boot, tab exists, init does not throw", async () => {
    const { JSDOM, VirtualConsole } = require("jsdom");
    const { indexedDB, IDBKeyRange } = require("fake-indexeddb");
    const www = path.join(__dirname, "..", "www");
    const html = fs.readFileSync(path.join(www, "index.html"), "utf8");
    const errors = [];
    const vc = new VirtualConsole();
    vc.on("jsdomError", (e) => {
      const msg = String((e.detail && e.detail.message) || e.message || e);
      // jsdom has no canvas 2d implementation — that specific notice is
      // expected and handled by the guarded init; anything else is real.
      if (!/canvas|getContext|Not implemented/i.test(msg)) errors.push(msg);
    });
    vc.on("error", (e) => errors.push("console.error: " + e));
    const dom = new JSDOM(html, {
      url: "https://localhost/", runScripts: "dangerously",
      pretendToBeVisual: true, virtualConsole: vc,
    });
    const w = dom.window;
    w.indexedDB = indexedDB;
    w.IDBKeyRange = IDBKeyRange;
    w.alert = () => {};
    w.URL.createObjectURL = () => "blob:fake";
    w.URL.revokeObjectURL = () => {};
    w.fetch = async () => { throw new Error("unexpected fetch in vibe test"); };
    w.localStorage.setItem("sabry_settings", JSON.stringify({
      provider: "gemini", key: "", openaiKey: "", lang: "ar",
      voiceOn: false, name: "Non Human", userName: "Ahmed",
    }));

    w.eval(fs.readFileSync(path.join(www, "vibe.js"), "utf8"));
    assert.ok(w.Vibe && typeof w.Vibe.initVibeUI === "function", "window.Vibe exposed");
    w.eval(fs.readFileSync(path.join(www, "app.js"), "utf8")); // boots + initVibeUI

    const d = w.document;
    assert.ok(d.getElementById("tab-vibe"), "tab-vibe section exists");
    assert.ok(d.querySelector('[data-tab="tab-vibe"]'), "bottom-nav Vibe button exists");
    for (const id of ["vibePrompt", "vibeTemplate", "vibeTitle", "vibeSub", "vibeStyle",
      "vibeAspect", "vibeDur", "vibeSpeed", "vibeColor", "vibeCanvas",
      "vibePreviewBtn", "vibeRenderBtn", "vibeStatus", "vibeResult",
      "musicMood", "musicBars", "musicPlayBtn", "musicWavBtn", "musicStatus", "musicAudio"]) {
      assert.ok(d.getElementById(id), "#" + id + " exists");
    }
    assert.ok(d.getElementById("vibeTemplate").options.length >= 5, "templates populated");
    assert.strictEqual(typeof w.__vibeT, "function", "__vibeT exposed");
    assert.ok(w.__vibeT("vibe.title").includes("Vibe"), "Arabic i18n resolves");
    assert.ok(d.querySelector('[data-i18n="settings.version"]').textContent.includes("3.6.0"),
      "settings version is 3.6.0");
    // Prompt typing drives style/mood through the real UI wiring.
    const prompt = d.getElementById("vibePrompt");
    prompt.value = "أغنية أطفال مرح";
    prompt.dispatchEvent(new w.Event("input", { bubbles: true }));
    assert.strictEqual(d.getElementById("vibeStyle").value, "kids");
    assert.strictEqual(d.getElementById("musicMood").value, "kids");
    // Template pick fills the editable fields.
    const tpl = d.getElementById("vibeTemplate");
    tpl.value = "nonhuman-eye";
    tpl.dispatchEvent(new w.Event("change", { bubbles: true }));
    assert.strictEqual(d.getElementById("vibeTitle").value, "مكانك");
    assert.strictEqual(d.getElementById("vibeStyle").value, "nonhuman");
    assert.deepStrictEqual(errors, [], "no page errors: " + errors.join(" | "));
    dom.window.close();
  });

  console.log("\nvibe.test.js: " + pass + " passed, " + fail + " failed");
  if (fail) process.exit(1);
})();
