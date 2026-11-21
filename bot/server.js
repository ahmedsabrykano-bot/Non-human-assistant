// بوت تيليجرام لنفس المساعد — نفس العقل، واجهة تانية.
// التشغيل: سيرفر شغال 24/7 (كمبيوترك، أو VPS رخيص، أو أي استضافة Node مجانية).
// الإعداد:
//   1. افتح @BotFather في تيليجرام → /newbot → خد التوكن.
//   2. انسخ .env.example إلى .env وحط التوكن + مفتاح Gemini أو OpenRouter.
//   3. npm install && node server.js
// ملحوظة صادقة: البوت مينفعش يعيش جوه الـ APK — أندرويد بيقتل العمليات الخلفية
// ومفيش IP ثابت. الـ APK للشات المباشر، والبوت للتيليجرام، والاتنين نفس العقل.

require("dotenv").config();
const { Telegraf } = require("telegraf");
const fs = require("fs");

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const GEMINI_KEY = process.env.GEMINI_API_KEY || "";
const OR_KEY = process.env.OPENROUTER_API_KEY || "";
const MEMORY_FILE = "./memory.json";

if (!BOT_TOKEN) { console.error("حط TELEGRAM_BOT_TOKEN في .env الأول"); process.exit(1); }

function loadMemory() {
  try { return JSON.parse(fs.readFileSync(MEMORY_FILE, "utf8")); } catch { return []; }
}
function saveMemory(m) { fs.writeFileSync(MEMORY_FILE, JSON.stringify(m, null, 2)); }

const GEMINI_MODELS = ["gemini-3.1-flash-lite-preview", "gemini-3-flash-preview", "gemini-flash-latest", "gemini-2.5-flash"];
const OR_MODELS = ["google/gemma-4-26b-a4b-it:free", "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", "meta-llama/llama-3.3-70b-instruct:free"];

async function callChat(base, key, model, messages, extraHeaders = {}) {
  const res = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key, ...extraHeaders },
    body: JSON.stringify({ model, messages, temperature: 0.7 }),
  });
  if (!res.ok) throw new Error(res.status + " " + (await res.text()).slice(0, 160));
  const data = await res.json();
  const out = (data.choices?.[0]?.message?.content || "").trim();
  if (!out) throw new Error("رد فاضي");
  return out;
}

async function ask(text, userName) {
  const memory = loadMemory();
  const mem = memory.map((m, i) => (i + 1) + ". " + m).join("\n");
  const system = "أنت مساعد ذكاء اصطناعي شخصي لصاحبك " + (userName || "المستخدم") + ". اتكلم باللهجة المصرية، باختصار وود. متخترعش تفاصيل مش متأكد منها."
    + (mem ? "\nحقائق تعرفها عن صاحبك:\n" + mem : "");
  const messages = [{ role: "system", content: system }, { role: "user", content: text }];
  const errors = [];
  if (GEMINI_KEY) {
    for (const m of GEMINI_MODELS) {
      try { return await callChat("https://generativelanguage.googleapis.com/v1beta/openai", GEMINI_KEY, m, messages); }
      catch (e) { errors.push("gemini/" + m + ": " + e.message); }
    }
  }
  if (OR_KEY) {
    for (const m of OR_MODELS) {
      try { return await callChat("https://openrouter.ai/api/v1", OR_KEY, m, messages, { "HTTP-Referer": "https://sabry-assistant.app", "X-Title": "Sabry Assistant" }); }
      catch (e) { errors.push("openrouter/" + m + ": " + e.message); }
    }
  }
  throw new Error("كل الموديلات المجانية رفضت دلوقتي (ضغط مؤقت غالبًا).\n" + errors.join("\n"));
}

const bot = new Telegraf(BOT_TOKEN);

bot.start((ctx) => ctx.reply("أهلًا 👋 أنا مساعدك الشخصي — غير بشري، خاص بيك انت بس.\nاكتب أي سؤال، أو:\n/img وصف الصورة — أولّد لك صورة\n/video — فيديو بالذكاء الاصطناعي\n/remember حقيقة — أحفظها عنك"));

bot.command("remember", (ctx) => {
  const fact = ctx.message.text.replace(/^\/remember\s*/i, "").trim();
  if (!fact) return ctx.reply("اكتب الحقيقة بعد الأمر، مثال: /remember بحب القهوة الصبح");
  const memory = loadMemory();
  memory.push(fact);
  saveMemory(memory);
  ctx.reply("تمام، حفظتها: «" + fact + "» ✅");
});

bot.command("img", async (ctx) => {
  const prompt = ctx.message.text.replace(/^\/img\s*/i, "").trim();
  if (!prompt) return ctx.reply("اكتب وصف الصورة بعد الأمر، مثال: /img old Cairo alley at night, cinematic");
  const url = "https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt) + "?width=768&height=1024&seed=" + Math.floor(Math.random() * 100000) + "&nologo=true";
  await ctx.replyWithPhoto({ url }, { caption: "الصورة 👆 — " + prompt });
});

bot.command("video", (ctx) => ctx.reply(
  "الفيديو المولّد محتاج حساب وكريدت — افتح من موبايلك:\n"
  + "• Flow / Veo: https://flow.google.com\n"
  + "• Runway: https://runwayml.com\n"
  + "• Kling: https://klingai.com\n"
  + "ولو عندك صور، تبويب «إبداع» في الـ APK بيعمل لك موشن فيديو منها مجانًا على موبايلك."
));

bot.on("text", async (ctx) => {
  const text = ctx.message.text;
  if (text.startsWith("/")) return;
  try {
    await ctx.sendChatAction("typing");
    const reply = await ask(text, ctx.from.first_name);
    await ctx.reply(reply);
  } catch (e) {
    await ctx.reply("حصلت مشكلة: " + e.message);
  }
});

bot.launch().then(() => console.log("البوت شغال ✅"));
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
