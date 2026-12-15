// Vibe Studio — v3.6.0
// Prompt-to-motion-video + generated music, 100% on-device and free:
// canvas animation recorded with MediaRecorder, music synthesized with
// WebAudio (no samples, no external APIs, no keys).
//
// UMD: in the browser it exposes window.Vibe; in Node it is require()-able
// so the pure logic (parsePrompt / generateScore / encodeWav / drawScene)
// is unit-tested in test/vibe.test.js. All DOM wiring is guarded.
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.Vibe = api;
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : null, function () {
  "use strict";

  // ---------- small utilities ----------
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function lerp(a, b, f) { return a + (b - a) * f; }
  // Deterministic PRNG (mulberry32) — same seed, same particles/melody.
  function rng(seed) {
    var a = (seed == null ? 42 : seed) >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashSeed(str) {
    var h = 2166136261;
    str = String(str || "");
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function midiToFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  // ---------- styles ----------
  var STYLES = {
    cinematic: {
      id: "cinematic", label: "Cinematic",
      bg: "#0a0805", bg2: "#2e1f08", accent: "#d4af37",
      text: "#fff7e0", subtext: "#d8c9a3", particle: "sparks",
    },
    mazag: {
      id: "mazag", label: "Mazag (gloomy)",
      bg: "#10151c", bg2: "#2a3644", accent: "#7fa3c0",
      text: "#dbe6f0", subtext: "#93a7ba", particle: "rain",
    },
    nonhuman: {
      id: "nonhuman", label: "Non-Human",
      bg: "#000000", bg2: "#1c0000", accent: "#E10600",
      text: "#ffffff", subtext: "#c9c9c9", particle: "rings",
    },
    kids: {
      id: "kids", label: "Kids",
      bg: "#ffe29f", bg2: "#ffa99f", accent: "#ff6b9d",
      text: "#3a2b4f", subtext: "#6b5580", particle: "bubbles",
      palette: ["#ff6b9d", "#ffd93d", "#6bcbff", "#95e06c", "#c39bff"],
    },
  };

  // ---------- editable templates ----------
  var TEMPLATES = [
    {
      id: "gloomy-monologue", label: "مونولوج كئيب — Mazag",
      title: "قوم", subtitle: "حتى لو الدنيا تقيلة… قوم",
      style: "mazag", duration: 10, aspect: "9:16", mood: "sad",
      prompt: "مونولوج حزين كئيب عن الاكتئاب والقيام من جديد",
    },
    {
      id: "nonhuman-eye", label: "عين اللا-بشر — Non-Human",
      title: "مكانك", subtitle: "سينما اللا-بشر",
      style: "nonhuman", duration: 10, aspect: "9:16", mood: "mystery",
      prompt: "غموض عين لا-بشر حمرا في الضلمة",
    },
    {
      id: "cinematic-success", label: "نجاح سينمائي — Cinematic",
      title: "النجاح", subtitle: "بيبدأ بخطوة واحدة",
      style: "cinematic", duration: 10, aspect: "9:16", mood: "cinematic",
      prompt: "سينمائي نجاح وتحفيز ذهبي",
    },
    {
      id: "kids-song", label: "أغنية أطفال — Kids",
      title: "يلا نلعب", subtitle: "أغنية صغيرة للأطفال",
      style: "kids", duration: 10, aspect: "16:9", mood: "kids",
      prompt: "أطفال مرح ألوان ولعب",
    },
    {
      id: "mystery-title", label: "عنوان غامض — Mystery",
      title: "الباب", subtitle: "نحن من فتحنا الباب",
      style: "nonhuman", duration: 15, aspect: "16:9", mood: "mystery",
      prompt: "mystery dark door غموض",
    },
  ];

  // ---------- prompt parsing ----------
  // Order matters: specific identities (non-human eye, kids) win over
  // generic mood words, so "عين حزينة" stays Non-Human, not Mazag.
  var MOOD_RULES = [
    {
      mood: "nonhuman", style: "nonhuman", tempo: 0.8, particleType: "rings", musicMood: "mystery",
      words: ["لا-بشر", "لا بشر", "اللا-بشر", "nonhuman", "non-human", "non human", "عين", "eye"],
    },
    {
      mood: "kids", style: "kids", tempo: 1.3, particleType: "bubbles", musicMood: "kids",
      words: ["أطفال", "اطفال", "طفل", "kids", "kid", "children", "child", "مرح", "لعب", "fun", "playful"],
    },
    {
      mood: "sad", style: "mazag", tempo: 0.7, particleType: "rain", musicMood: "sad",
      words: ["حزين", "حزن", "كئيب", "كآبة", "اكتئاب", "مزاج", "وحيد", "وحدة", "sad", "gloomy", "depression", "lonely", "melancholy"],
    },
    {
      mood: "mystery", style: "nonhuman", tempo: 0.85, particleType: "rings", musicMood: "mystery",
      words: ["غموض", "غامض", "سر", "mystery", "mysterious", "dark", "ضلمة", "ظلام"],
    },
    {
      mood: "success", style: "cinematic", tempo: 1.15, particleType: "sparks", musicMood: "cinematic",
      words: ["نجاح", "ناجح", "تحفيز", "قوم", "success", "motivation", "motivational", "rise", "winner"],
    },
    {
      mood: "cinematic", style: "cinematic", tempo: 1.0, particleType: "sparks", musicMood: "cinematic",
      words: ["سينمائي", "سينما", "فيلم", "cinematic", "cinema", "film", "movie", "ذهبي", "gold"],
    },
  ];

  function parsePrompt(text) {
    var s = String(text || "").toLowerCase();
    for (var i = 0; i < MOOD_RULES.length; i++) {
      var rule = MOOD_RULES[i];
      for (var j = 0; j < rule.words.length; j++) {
        if (s.indexOf(rule.words[j]) !== -1) {
          var st = STYLES[rule.style];
          return {
            mood: rule.mood, style: rule.style, musicMood: rule.musicMood,
            tempo: rule.tempo, particleType: rule.particleType,
            palette: { bg: st.bg, bg2: st.bg2, accent: st.accent, text: st.text, subtext: st.subtext },
          };
        }
      }
    }
    var d = STYLES.cinematic;
    return {
      mood: "cinematic", style: "cinematic", musicMood: "cinematic",
      tempo: 1.0, particleType: "sparks",
      palette: { bg: d.bg, bg2: d.bg2, accent: d.accent, text: d.text, subtext: d.subtext },
    };
  }

  function aspectSize(aspect) {
    if (aspect === "1:1") return { width: 1080, height: 1080 };
    if (aspect === "16:9") return { width: 1280, height: 720 };
    return { width: 720, height: 1280 }; // 9:16 default
  }

  // ---------- scene drawing ----------
  // Deterministic in t: same params + same t = same frame; different t =
  // real motion (rising particles / expanding rings / rain, camera
  // zoom-pan, word-by-word text reveal). Word-level (not letter-level)
  // reveal keeps Arabic letter joining intact.
  function drawScene(ctx, w, h, t, params) {
    params = params || {};
    var style = STYLES[params.style] || STYLES.cinematic;
    var accent = params.accent || style.accent;
    var duration = Math.max(1, params.duration || 10);
    var speed = params.speed || 1;
    var tt = Math.max(0, t) * speed;
    var progress = clamp(tt / duration, 0, 1);
    var particleType = params.particleType || style.particle;
    var seed = params.seed == null ? hashSeed((params.title || "") + style.id) : params.seed;
    var minSide = Math.min(w, h);

    ctx.save();

    // Animated gradient background (slow hue/depth drift via stop shift).
    var drift = 0.5 + 0.5 * Math.sin(tt * 0.35);
    if (ctx.createLinearGradient) {
      var g = ctx.createLinearGradient(0, 0, w * drift, h);
      g.addColorStop(0, style.bg);
      g.addColorStop(0.55, style.bg2);
      g.addColorStop(1, style.bg);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = style.bg;
    }
    ctx.fillRect(0, 0, w, h);

    // Camera zoom-pan for everything except the background fill.
    var zoom = 1 + 0.14 * progress;
    var panX = Math.sin(tt * 0.25) * w * 0.015;
    var panY = -progress * h * 0.02;
    ctx.translate(w / 2 + panX, h / 2 + panY);
    ctx.scale(zoom, zoom);
    ctx.translate(-w / 2, -h / 2);

    // Soft accent glow that breathes.
    if (ctx.createRadialGradient) {
      var glowR = minSide * (0.55 + 0.08 * Math.sin(tt * 0.9));
      var rg = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, glowR);
      rg.addColorStop(0, hexA(accent, 0.28));
      rg.addColorStop(1, hexA(accent, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(-w * 0.2, -h * 0.2, w * 1.4, h * 1.4);
    }

    if (particleType === "rings") drawRings(ctx, w, h, tt, accent);
    drawParticles(ctx, w, h, tt, particleType, style, accent, seed);

    drawText(ctx, w, h, tt, params, style, accent);

    ctx.restore();

    // Cinematic letterbox bars easing in.
    if (style.id === "cinematic") {
      var bar = h * 0.07 * clamp(tt / 1.2, 0, 1);
      ctx.save();
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, bar);
      ctx.fillRect(0, h - bar, w, bar);
      ctx.restore();
    }

    // Vignette.
    if (ctx.createRadialGradient) {
      ctx.save();
      var vg = ctx.createRadialGradient(w / 2, h / 2, minSide * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function hexA(hex, alpha) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
    if (!m) return "rgba(255,255,255," + alpha + ")";
    var n = parseInt(m[1], 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + alpha + ")";
  }

  function drawRings(ctx, w, h, tt, accent) {
    var cx = w / 2, cy = h * 0.36, maxR = Math.min(w, h) * 0.46;
    ctx.save();
    for (var i = 0; i < 4; i++) {
      var phase = (tt * 0.18 + i / 4) % 1;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1, phase * maxR), 0, Math.PI * 2);
      ctx.strokeStyle = hexA(accent, 0.75 * (1 - phase));
      ctx.lineWidth = Math.max(1, Math.min(w, h) * 0.006 * (1 - phase) + 1);
      ctx.stroke();
    }
    // The eye: outer ring + pupil that looks around slowly.
    var eyeR = Math.min(w, h) * 0.13;
    ctx.beginPath();
    ctx.arc(cx, cy, eyeR, 0, Math.PI * 2);
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(2, eyeR * 0.09);
    ctx.stroke();
    var lookX = Math.sin(tt * 0.6) * eyeR * 0.35;
    var lookY = Math.cos(tt * 0.43) * eyeR * 0.2;
    ctx.beginPath();
    ctx.arc(cx + lookX, cy + lookY, eyeR * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(ctx, w, h, tt, type, style, accent, seed) {
    var rand = rng(seed);
    var count = type === "rain" ? 110 : 80;
    var colors = style.palette || [accent, style.text];
    ctx.save();
    for (var i = 0; i < count; i++) {
      var x0 = rand(), y0 = rand(), r0 = rand(), sp = 0.5 + rand(), ph = rand() * Math.PI * 2;
      var x, y, r;
      if (type === "rain") {
        // Rain falls down, slight slant, wraps around.
        var fall = (y0 + tt * 0.22 * sp) % 1;
        x = ((x0 + fall * 0.06) % 1) * w;
        y = fall * h;
        var len = h * (0.02 + r0 * 0.03);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - len * 0.18, y + len);
        ctx.strokeStyle = hexA(accent, 0.16 + r0 * 0.3);
        ctx.lineWidth = 1 + r0 * 1.5;
        ctx.stroke();
      } else if (type === "bubbles") {
        var riseB = (y0 - tt * 0.05 * sp) % 1; if (riseB < 0) riseB += 1;
        x = x0 * w + Math.sin(tt * 1.4 + ph) * w * 0.02;
        y = riseB * h;
        r = Math.min(w, h) * (0.012 + r0 * 0.035);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = hexA(colors[i % colors.length], 0.35 + r0 * 0.4);
        ctx.fill();
      } else {
        // sparks / dust rising with sway + twinkle.
        var rise = (y0 - tt * 0.045 * sp) % 1; if (rise < 0) rise += 1;
        x = x0 * w + Math.sin(tt * 0.9 + ph) * w * 0.018;
        y = rise * h;
        r = Math.min(w, h) * (0.003 + r0 * 0.009);
        var tw = 0.35 + 0.65 * Math.abs(Math.sin(tt * 1.7 + ph));
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.6, r), 0, Math.PI * 2);
        ctx.fillStyle = hexA(i % 4 === 0 ? style.text : accent, 0.75 * tw);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function wrapWords(title, maxChars) {
    var words = String(title || "").trim().split(/\s+/).filter(Boolean);
    var lines = [], line = [];
    words.forEach(function (word) {
      var joined = line.concat(word).join(" ");
      if (line.length && joined.length > maxChars) { lines.push(line); line = [word]; }
      else line.push(word);
    });
    if (line.length) lines.push(line);
    return lines.length ? lines : [[]];
  }

  function drawText(ctx, w, h, tt, params, style, accent) {
    var title = String(params.title || "").trim();
    var subtitle = String(params.subtitle || "").trim();
    if (!title && !subtitle) return;
    var minSide = Math.min(w, h);
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    if (title) {
      var lines = wrapWords(title, w > h ? 22 : 14);
      var fontPx = Math.round(minSide * (title.length > 18 ? 0.085 : 0.115));
      ctx.font = "800 " + fontPx + "px system-ui, 'Segoe UI', Tahoma, sans-serif";
      var lineH = fontPx * 1.35;
      var startY = h * (style.id === "nonhuman" ? 0.62 : 0.46) - ((lines.length - 1) * lineH) / 2;
      var wordIndex = 0;
      // Measure each line once so words can be placed left-to-right of
      // their own line while still revealing one by one. (Arabic lines
      // render correctly per-word; word order follows the typed order.)
      lines.forEach(function (lineWords, li) {
        var widths = lineWords.map(function (word) {
          return ctx.measureText ? ctx.measureText(word).width : word.length * fontPx * 0.6;
        });
        var gap = fontPx * 0.32;
        var total = widths.reduce(function (a, b) { return a + b; }, 0) + gap * Math.max(0, lineWords.length - 1);
        // Arabic reads right-to-left: first word sits rightmost.
        var rtl = /[\u0600-\u06FF]/.test(title);
        var x = rtl ? w / 2 + total / 2 : w / 2 - total / 2;
        lineWords.forEach(function (word, wi) {
          var local = clamp((tt - 0.25 - wordIndex * 0.32) / 0.55, 0, 1);
          var eased = 1 - Math.pow(1 - local, 3);
          ctx.globalAlpha = eased;
          ctx.fillStyle = style.text;
          var cx = rtl ? x - widths[wi] / 2 : x + widths[wi] / 2;
          ctx.fillText(word, cx, startY + li * lineH + (1 - eased) * fontPx * 0.55);
          x += rtl ? -(widths[wi] + gap) : widths[wi] + gap;
          wordIndex++;
        });
      });
      ctx.globalAlpha = 1;

      // Accent rule that grows under the title.
      var ruleW = minSide * 0.34 * clamp((tt - 0.7) / 0.9, 0, 1);
      if (ruleW > 1) {
        ctx.fillStyle = accent;
        ctx.fillRect(w / 2 - ruleW / 2, startY + lines.length * lineH * 0.72, ruleW, Math.max(2, minSide * 0.008));
      }
    }

    if (subtitle) {
      var subLocal = clamp((tt - 1.15) / 0.8, 0, 1);
      var subEased = 1 - Math.pow(1 - subLocal, 3);
      var subPx = Math.round(minSide * 0.045);
      ctx.font = "500 " + subPx + "px system-ui, 'Segoe UI', Tahoma, sans-serif";
      ctx.globalAlpha = subEased;
      ctx.fillStyle = style.subtext;
      var subY = h * (style.id === "nonhuman" ? 0.74 : 0.62);
      ctx.fillText(subtitle, w / 2, subY + (1 - subEased) * subPx * 0.8);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // ---------- video recording ----------
  var MIME_CANDIDATES = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];

  function pickMimeType(MediaRecorderCtor) {
    if (!MediaRecorderCtor || typeof MediaRecorderCtor.isTypeSupported !== "function") return "";
    for (var i = 0; i < MIME_CANDIDATES.length; i++) {
      try { if (MediaRecorderCtor.isTypeSupported(MIME_CANDIDATES[i])) return MIME_CANDIDATES[i]; }
      catch (e) { /* keep trying */ }
    }
    return "";
  }

  function recordVideo(canvas, params) {
    params = params || {};
    return new Promise(function (resolve, reject) {
      var MR = typeof MediaRecorder !== "undefined" ? MediaRecorder : null;
      if (!canvas || typeof canvas.captureStream !== "function" || !MR) {
        reject(new Error("تسجيل الفيديو مش مدعوم على الجهاز/المتصفح ده — جرّب متصفح أحدث. (Video recording is not supported here.)"));
        return;
      }
      var ctx = canvas.getContext && canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("الكانفس مش جاهز للتسجيل. (Canvas is not available.)"));
        return;
      }
      var mimeType = pickMimeType(MR);
      var stream;
      try { stream = canvas.captureStream(30); }
      catch (e) { reject(new Error("مش قادر أبدأ تسجيل الفيديو: " + e.message)); return; }

      var recorder;
      try {
        recorder = mimeType
          ? new MR(stream, { mimeType: mimeType, videoBitsPerSecond: 6000000 })
          : new MR(stream);
      } catch (e) {
        try { recorder = new MR(stream); mimeType = recorder.mimeType || ""; }
        catch (e2) { reject(new Error("مش قادر أبدأ التسجيل: " + e2.message)); return; }
      }

      var duration = clamp(params.duration || 5, 1, 60);
      var chunks = [];
      recorder.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
      recorder.onerror = function (ev) {
        reject(new Error("التسجيل وقف بخطأ: " + ((ev && ev.error && ev.error.message) || "unknown")));
      };
      recorder.onstop = function () {
        if (stream.getTracks) stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
        var type = mimeType || recorder.mimeType || "video/webm";
        var ext = type.indexOf("mp4") !== -1 ? "mp4" : "webm";
        resolve({ blob: new Blob(chunks, { type: type }), ext: ext, mimeType: type });
      };

      var sceneParams = Object.assign({}, params, { duration: duration * (params.speed || 1) });
      var raf = typeof requestAnimationFrame !== "undefined"
        ? requestAnimationFrame
        : function (cb) { return setTimeout(function () { cb(Date.now()); }, 33); };
      var start = null;
      function frame(now) {
        if (start === null) start = now;
        var elapsed = (now - start) / 1000;
        drawScene(ctx, canvas.width, canvas.height, Math.min(elapsed, duration), sceneParams);
        if (typeof params.onProgress === "function") params.onProgress(clamp(elapsed / duration, 0, 1));
        if (elapsed < duration) raf(frame);
        else if (recorder.state !== "inactive") recorder.stop();
      }
      drawScene(ctx, canvas.width, canvas.height, 0, sceneParams);
      recorder.start(250);
      raf(frame);
    });
  }

  // ---------- music ----------
  // Chords are midi note arrays; every chord/bass/melody pitch class is in
  // the mood's scale, so generated lines never clash with the harmony.
  var MOODS = {
    sad: {
      id: "sad", label: "Sad piano", tempo: 72,
      scale: [9, 11, 0, 2, 4, 5, 7], // A natural minor
      chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], // Am F C G
      melodyDensity: 0.55, eighth: false, drums: "soft",
    },
    mystery: {
      id: "mystery", label: "Mystery", tempo: 84,
      scale: [2, 4, 5, 7, 9, 10, 1], // D harmonic minor
      chords: [[50, 53, 57], [58, 62, 65], [57, 61, 64], [55, 58, 62]], // Dm Bb A Gm
      melodyDensity: 0.7, eighth: false, drums: "sparse",
    },
    kids: {
      id: "kids", label: "Kids upbeat", tempo: 122,
      scale: [0, 2, 4, 5, 7, 9, 11], // C major
      chords: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], // C G Am F
      melodyDensity: 0.9, eighth: true, drums: "full",
    },
    cinematic: {
      id: "cinematic", label: "Cinematic", tempo: 92,
      scale: [2, 4, 6, 7, 9, 11, 1], // D major
      chords: [[50, 54, 57], [57, 61, 64], [59, 62, 66], [55, 59, 62]], // D A Bm G
      melodyDensity: 0.75, eighth: false, drums: "full",
    },
  };
  // Friendly aliases named in the spec.
  MOODS["sad-piano"] = MOODS.sad;
  MOODS["kids-upbeat"] = MOODS.kids;

  function moodOf(name) { return MOODS[name] || MOODS.cinematic; }

  // Returns an array of note events {time, dur, midi, type, velocity,
  // drum?} with .mood/.tempo/.bars/.duration attached for renderers.
  function generateScore(moodName, bars, seed) {
    var mood = moodOf(moodName);
    bars = clamp(Math.round(bars || 4), 1, 32);
    var rand = rng(seed == null ? 42 : seed);
    var beat = 60 / mood.tempo;
    var barDur = beat * 4;
    var events = [];

    for (var bar = 0; bar < bars; bar++) {
      var chord = mood.chords[bar % mood.chords.length];
      var barStart = bar * barDur;

      chord.forEach(function (midi) {
        events.push({ time: barStart, dur: barDur * 0.95, midi: midi, type: "chord", velocity: 0.42 });
      });
      // Bass on 1 and 3 (every beat for kids, to keep it bouncy).
      var bassBeats = mood.id === "kids" ? [0, 1, 2, 3] : [0, 2];
      bassBeats.forEach(function (b) {
        events.push({
          time: barStart + b * beat, dur: beat * 0.9,
          midi: chord[0] - 12, type: "bass", velocity: 0.6,
        });
      });

      // Melody: chord tones an octave up, occasionally a scale neighbour.
      var steps = mood.eighth ? 8 : 4;
      var stepDur = barDur / steps;
      var lastIdx = 1;
      for (var s = 0; s < steps; s++) {
        if (rand() > mood.melodyDensity) continue;
        var pick = rand();
        var midi;
        if (pick < 0.72) {
          lastIdx = clamp(lastIdx + (rand() < 0.5 ? -1 : 1), 0, chord.length - 1);
          midi = chord[lastIdx] + 12;
        } else {
          // Scale note near the chord register.
          var pc = mood.scale[Math.floor(rand() * mood.scale.length)];
          var base = chord[0] + 12;
          midi = base + ((pc - (base % 12) + 12) % 12);
          if (midi > 84) midi -= 12;
        }
        events.push({
          time: barStart + s * stepDur,
          dur: stepDur * (mood.id === "sad" ? 1.8 : 0.92),
          midi: midi, type: "melody", velocity: 0.55 + rand() * 0.3,
        });
      }

      // Drums (midi 36 = kick, 42 = hat, GM convention).
      function drum(time, kind, velocity) {
        events.push({
          time: time, dur: kind === "kick" ? 0.18 : 0.05,
          midi: kind === "kick" ? 36 : 42, type: "drum", drum: kind, velocity: velocity,
        });
      }
      if (mood.drums === "full") {
        drum(barStart, "kick", 0.8); drum(barStart + 2 * beat, "kick", 0.8);
        for (var hb = 0; hb < 8; hb++) drum(barStart + hb * beat / 2, "hat", hb % 2 ? 0.22 : 0.35);
      } else if (mood.drums === "sparse") {
        drum(barStart, "kick", 0.45);
        drum(barStart + 2.5 * beat, "hat", 0.18);
      } else { // soft
        drum(barStart + beat, "hat", 0.1);
        drum(barStart + 3 * beat, "hat", 0.1);
      }
    }

    events.sort(function (a, b) { return a.time - b.time || a.midi - b.midi; });
    events.mood = mood.id;
    events.tempo = mood.tempo;
    events.bars = bars;
    events.duration = bars * barDur;
    return events;
  }

  function scoreEvents(score) {
    if (Array.isArray(score)) return score;
    if (score && Array.isArray(score.events)) return score.events;
    return [];
  }
  function scoreDuration(score) {
    if (score && typeof score.duration === "number") return score.duration;
    var end = 0;
    scoreEvents(score).forEach(function (e) { end = Math.max(end, e.time + e.dur); });
    return end;
  }

  // Schedule a score on any BaseAudioContext (live or offline).
  function scheduleScore(ctx, destination, score, startAt) {
    var sources = [];
    var master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(destination);

    var noiseBuffer = null;
    function getNoise() {
      if (!noiseBuffer) {
        noiseBuffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.3), ctx.sampleRate);
        var data = noiseBuffer.getChannelData(0);
        var rand = rng(7);
        for (var i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
      }
      return noiseBuffer;
    }

    function tone(midi, time, dur, velocity, type, harmonicGain) {
      var osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = midiToFreq(midi);
      var gain = ctx.createGain();
      var peak = velocity * 0.32;
      // Piano-ish: fast attack, exponential decay.
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.08, dur));
      osc.connect(gain); gain.connect(master);
      osc.start(time); osc.stop(time + Math.max(0.1, dur) + 0.05);
      sources.push(osc);
      if (harmonicGain) {
        var harm = ctx.createOscillator();
        harm.type = "sine";
        harm.frequency.value = midiToFreq(midi) * 2;
        var hg = ctx.createGain();
        hg.gain.setValueAtTime(0.0001, time);
        hg.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * harmonicGain), time + 0.01);
        hg.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.06, dur * 0.6));
        harm.connect(hg); hg.connect(master);
        harm.start(time); harm.stop(time + Math.max(0.08, dur) + 0.05);
        sources.push(harm);
      }
    }

    scoreEvents(score).forEach(function (ev) {
      var time = startAt + ev.time;
      var vel = ev.velocity == null ? 0.6 : ev.velocity;
      if (ev.type === "drum") {
        if (ev.drum === "hat" || ev.midi === 42) {
          var src = ctx.createBufferSource();
          src.buffer = getNoise();
          var hp = ctx.createBiquadFilter();
          hp.type = "highpass"; hp.frequency.value = 7000;
          var hg2 = ctx.createGain();
          hg2.gain.setValueAtTime(vel * 0.25, time);
          hg2.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
          src.connect(hp); hp.connect(hg2); hg2.connect(master);
          src.start(time); src.stop(time + 0.08);
          sources.push(src);
        } else { // kick: pitch drop
          var osc = ctx.createOscillator();
          osc.type = "sine";
          osc.frequency.setValueAtTime(150, time);
          osc.frequency.exponentialRampToValueAtTime(48, time + 0.14);
          var kg = ctx.createGain();
          kg.gain.setValueAtTime(vel * 0.7, time);
          kg.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
          osc.connect(kg); kg.connect(master);
          osc.start(time); osc.stop(time + 0.22);
          sources.push(osc);
        }
      } else if (ev.type === "bass") {
        tone(ev.midi, time, ev.dur, vel, "sine", 0.15);
      } else if (ev.type === "chord") {
        tone(ev.midi, time, ev.dur, vel * 0.8, "triangle", 0.2);
      } else { // melody
        tone(ev.midi, time, ev.dur, vel, "triangle", 0.35);
      }
    });
    return sources;
  }

  function playScore(score, opts) {
    opts = opts || {};
    var AC = typeof AudioContext !== "undefined" ? AudioContext
      : typeof webkitAudioContext !== "undefined" ? webkitAudioContext : null;
    if (!AC) throw new Error("الصوت مش مدعوم على الجهاز/المتصفح ده. (WebAudio is not supported here.)");
    var ctx = opts.context || new AC();
    if (ctx.resume) ctx.resume();
    var sources = scheduleScore(ctx, ctx.destination, score, ctx.currentTime + 0.06);
    return {
      context: ctx,
      duration: scoreDuration(score),
      stop: function () {
        sources.forEach(function (s) { try { s.stop(); } catch (e) {} });
        if (!opts.context && ctx.close) ctx.close().catch(function () {});
      },
    };
  }

  // 16-bit PCM WAV encoding. Pure: accepts an AudioBuffer-like
  // {sampleRate, numberOfChannels, length, getChannelData(i)} or
  // {sampleRate, channels: [Float32Array, ...]}.
  function encodeWavBytes(buffer) {
    var sampleRate = buffer.sampleRate || 44100;
    var channels;
    if (Array.isArray(buffer.channels)) channels = buffer.channels;
    else {
      channels = [];
      var n = buffer.numberOfChannels || 1;
      for (var c = 0; c < n; c++) channels.push(buffer.getChannelData(c));
    }
    var numChannels = Math.max(1, channels.length);
    var length = channels[0] ? channels[0].length : 0;
    var dataSize = length * numChannels * 2;
    var bytes = new Uint8Array(44 + dataSize);
    var view = new DataView(bytes.buffer);
    function writeStr(offset, str) {
      for (var i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    }
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true); // PCM fmt chunk size
    view.setUint16(20, 1, true); // audio format PCM
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 2, true); // byte rate
    view.setUint16(32, numChannels * 2, true); // block align
    view.setUint16(34, 16, true); // bits per sample
    writeStr(36, "data");
    view.setUint32(40, dataSize, true);

    var offset = 44;
    for (var i = 0; i < length; i++) {
      for (var ch = 0; ch < numChannels; ch++) {
        var sample = clamp(channels[ch][i] || 0, -1, 1);
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
      }
    }
    return bytes;
  }

  function encodeWav(buffer) {
    var bytes = encodeWavBytes(buffer);
    if (typeof Blob !== "undefined") return new Blob([bytes], { type: "audio/wav" });
    return bytes;
  }

  function renderWav(score, opts) {
    opts = opts || {};
    var OAC = typeof OfflineAudioContext !== "undefined" ? OfflineAudioContext
      : typeof webkitOfflineAudioContext !== "undefined" ? webkitOfflineAudioContext : null;
    if (!OAC) {
      return Promise.reject(new Error("تصدير WAV مش مدعوم على الجهاز/المتصفح ده. (OfflineAudioContext is not supported here.)"));
    }
    var sampleRate = opts.sampleRate || 44100;
    var duration = scoreDuration(score) + 0.4; // let the last note ring out
    var ctx = new OAC(2, Math.ceil(sampleRate * duration), sampleRate);
    scheduleScore(ctx, ctx.destination, score, 0.02);
    return ctx.startRendering().then(function (buffer) { return encodeWav(buffer); });
  }

  // ---------- UI wiring ----------
  var AR_DEFAULTS = {
    "vibe.preview": "▶ معاينة",
    "vibe.stopPreview": "⏸ إيقاف المعاينة",
    "vibe.rendering": "بيتسجّل الفيديو… {n}%",
    "vibe.renderDone": "جاهز — حمّل الفيديو من تحت.",
    "vibe.downloadVideo": "⬇ تحميل الفيديو",
    "vibe.detected": "اتعرّف على المزاج: {mood} — ظبطت الستايل واللون والموسيقى.",
    "vibe.musicPlaying": "الموسيقى شغالة…",
    "vibe.musicDone": "جاهز — شغّلها أو حمّل ملف WAV.",
    "vibe.downloadWav": "⬇ تحميل WAV",
    "vibe.templateNone": "— اختر قالب جاهز —",
  };
  function tr(key, fallback, vars) {
    var s = null;
    if (typeof window !== "undefined" && typeof window.__vibeT === "function") {
      try { s = window.__vibeT(key); } catch (e) { s = null; }
      if (s === key) s = null; // app.js t() echoes unknown keys
    }
    if (!s) s = fallback || AR_DEFAULTS[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }

  function initVibeUI() {
    if (typeof document === "undefined") return false;
    var $ = function (id) { return document.getElementById(id); };
    var canvas = $("vibeCanvas");
    if (!canvas || canvas.dataset.vibeInit) return !!canvas;
    canvas.dataset.vibeInit = "1";

    var els = {
      prompt: $("vibePrompt"), template: $("vibeTemplate"),
      title: $("vibeTitle"), sub: $("vibeSub"), style: $("vibeStyle"),
      aspect: $("vibeAspect"), dur: $("vibeDur"), speed: $("vibeSpeed"),
      color: $("vibeColor"), previewBtn: $("vibePreviewBtn"),
      renderBtn: $("vibeRenderBtn"), status: $("vibeStatus"),
      result: $("vibeResult"), mood: $("musicMood"), bars: $("musicBars"),
      playBtn: $("musicPlayBtn"), wavBtn: $("musicWavBtn"),
      musicStatus: $("musicStatus"), audio: $("musicAudio"),
    };
    var ctx = null;
    try { ctx = canvas.getContext && canvas.getContext("2d"); } catch (e) { ctx = null; }
    var particleType = null;
    var playing = false, rafId = null, playStart = null, sceneT = 1.6;
    var currentPlay = null, lastVideoUrl = null, lastWavUrl = null;

    // Populate templates once.
    if (els.template && !els.template.options.length) {
      var none = document.createElement("option");
      none.value = ""; none.textContent = tr("vibe.templateNone");
      els.template.appendChild(none);
      TEMPLATES.forEach(function (tpl) {
        var opt = document.createElement("option");
        opt.value = tpl.id; opt.textContent = tpl.label;
        els.template.appendChild(opt);
      });
    }

    function readParams() {
      var styleId = (els.style && els.style.value) || "cinematic";
      return {
        title: els.title ? els.title.value : "",
        subtitle: els.sub ? els.sub.value : "",
        style: styleId,
        accent: els.color ? els.color.value : (STYLES[styleId] || {}).accent,
        duration: Number(els.dur && els.dur.value) || 10,
        speed: Number(els.speed && els.speed.value) || 1,
        particleType: particleType || undefined,
        seed: hashSeed(((els.title && els.title.value) || "") + styleId),
      };
    }
    function resizeCanvas() {
      var size = aspectSize(els.aspect ? els.aspect.value : "9:16");
      canvas.width = size.width;
      canvas.height = size.height;
    }
    function drawOnce(t) {
      if (!ctx) return;
      sceneT = t;
      drawScene(ctx, canvas.width, canvas.height, t, readParams());
    }
    function setStatus(msg) { if (els.status) els.status.textContent = msg; }
    function setMusicStatus(msg) { if (els.musicStatus) els.musicStatus.textContent = msg; }

    function stopPreview() {
      playing = false;
      if (rafId !== null && typeof cancelAnimationFrame !== "undefined") cancelAnimationFrame(rafId);
      rafId = null; playStart = null;
      if (els.previewBtn) els.previewBtn.textContent = tr("vibe.preview");
    }
    function previewLoop(now) {
      if (!playing) return;
      if (playStart === null) playStart = now - sceneT * 1000;
      var dur = readParams().duration;
      var elapsed = ((now - playStart) / 1000) % dur;
      drawOnce(elapsed);
      rafId = requestAnimationFrame(previewLoop);
    }

    if (els.prompt) els.prompt.addEventListener("input", function () {
      var parsed = parsePrompt(els.prompt.value);
      particleType = parsed.particleType;
      if (els.style) els.style.value = parsed.style;
      if (els.color) els.color.value = parsed.palette.accent;
      if (els.mood) els.mood.value = parsed.musicMood;
      if (els.speed) els.speed.value = String(clamp(parsed.tempo, 0.5, 2));
      setStatus(tr("vibe.detected", null, { mood: parsed.mood }));
      drawOnce(sceneT);
    });

    if (els.template) els.template.addEventListener("change", function () {
      var tpl = TEMPLATES.filter(function (x) { return x.id === els.template.value; })[0];
      if (!tpl) return;
      if (els.prompt) els.prompt.value = tpl.prompt;
      if (els.title) els.title.value = tpl.title;
      if (els.sub) els.sub.value = tpl.subtitle;
      if (els.style) els.style.value = tpl.style;
      if (els.aspect) els.aspect.value = tpl.aspect;
      if (els.dur) els.dur.value = String(tpl.duration);
      if (els.mood) els.mood.value = tpl.mood;
      if (els.color) els.color.value = STYLES[tpl.style].accent;
      particleType = STYLES[tpl.style].particle;
      resizeCanvas();
      drawOnce(1.6);
    });

    [els.title, els.sub, els.speed, els.color].forEach(function (el) {
      if (el) el.addEventListener("input", function () { drawOnce(sceneT); });
    });
    if (els.style) els.style.addEventListener("change", function () {
      particleType = null; // fall back to the style's own particles
      if (els.color && STYLES[els.style.value]) els.color.value = STYLES[els.style.value].accent;
      drawOnce(sceneT);
    });
    if (els.aspect) els.aspect.addEventListener("change", function () { resizeCanvas(); drawOnce(sceneT); });
    if (els.dur) els.dur.addEventListener("change", function () { drawOnce(sceneT); });

    if (els.previewBtn) els.previewBtn.addEventListener("click", function () {
      if (playing) { stopPreview(); return; }
      if (!ctx || typeof requestAnimationFrame === "undefined") {
        setStatus(tr("vibe.renderUnsupported", "المعاينة مش مدعومة هنا."));
        return;
      }
      playing = true; playStart = null; sceneT = 0;
      els.previewBtn.textContent = tr("vibe.stopPreview");
      rafId = requestAnimationFrame(previewLoop);
    });

    if (els.renderBtn) els.renderBtn.addEventListener("click", function () {
      stopPreview();
      var params = readParams();
      els.renderBtn.disabled = true;
      setStatus(tr("vibe.rendering", null, { n: 0 }));
      params.onProgress = function (f) {
        setStatus(tr("vibe.rendering", null, { n: Math.round(f * 100) }));
      };
      recordVideo(canvas, params).then(function (out) {
        if (lastVideoUrl && typeof URL !== "undefined") URL.revokeObjectURL(lastVideoUrl);
        lastVideoUrl = URL.createObjectURL(out.blob);
        if (els.result) {
          els.result.innerHTML = "";
          var video = document.createElement("video");
          video.src = lastVideoUrl; video.controls = true; video.playsInline = true;
          video.className = "vibe-video";
          var link = document.createElement("a");
          link.href = lastVideoUrl;
          link.download = "vibe-studio." + out.ext;
          link.textContent = tr("vibe.downloadVideo") + " (." + out.ext + ")";
          link.className = "vibe-download";
          els.result.appendChild(video);
          els.result.appendChild(link);
        }
        setStatus(tr("vibe.renderDone"));
      }).catch(function (err) {
        setStatus(err && err.message ? err.message : String(err));
      }).then(function () { els.renderBtn.disabled = false; });
    });

    function currentScore() {
      var mood = els.mood ? els.mood.value : "cinematic";
      var bars = Number(els.bars && els.bars.value) || 4;
      var seed = hashSeed(mood + "|" + ((els.title && els.title.value) || "") + "|" + bars);
      return generateScore(mood, bars, seed);
    }

    if (els.playBtn) els.playBtn.addEventListener("click", function () {
      try {
        if (currentPlay) currentPlay.stop();
        currentPlay = playScore(currentScore());
        setMusicStatus(tr("vibe.musicPlaying"));
      } catch (err) {
        setMusicStatus(err && err.message ? err.message : String(err));
      }
    });

    if (els.wavBtn) els.wavBtn.addEventListener("click", function () {
      els.wavBtn.disabled = true;
      renderWav(currentScore()).then(function (blob) {
        if (lastWavUrl && typeof URL !== "undefined") URL.revokeObjectURL(lastWavUrl);
        lastWavUrl = URL.createObjectURL(blob);
        if (els.audio) { els.audio.src = lastWavUrl; els.audio.hidden = false; }
        var old = document.getElementById("musicDownload");
        if (old) old.remove();
        var link = document.createElement("a");
        link.id = "musicDownload";
        link.href = lastWavUrl;
        link.download = "vibe-music.wav";
        link.textContent = tr("vibe.downloadWav");
        link.className = "vibe-download";
        if (els.musicStatus && els.musicStatus.parentNode) {
          els.musicStatus.parentNode.insertBefore(link, els.musicStatus.nextSibling);
        }
        setMusicStatus(tr("vibe.musicDone"));
      }).catch(function (err) {
        setMusicStatus(err && err.message ? err.message : String(err));
      }).then(function () { els.wavBtn.disabled = false; });
    });

    resizeCanvas();
    drawOnce(1.6); // a frame with the text already revealed
    return true;
  }

  return {
    STYLES: STYLES,
    TEMPLATES: TEMPLATES,
    MOODS: MOODS,
    MIME_CANDIDATES: MIME_CANDIDATES,
    parsePrompt: parsePrompt,
    aspectSize: aspectSize,
    drawScene: drawScene,
    recordVideo: recordVideo,
    pickMimeType: pickMimeType,
    generateScore: generateScore,
    encodeWav: encodeWav,
    encodeWavBytes: encodeWavBytes,
    renderWav: renderWav,
    playScore: playScore,
    midiToFreq: midiToFreq,
    hashSeed: hashSeed,
    initVibeUI: initVibeUI,
  };
});
