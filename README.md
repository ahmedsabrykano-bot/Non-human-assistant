# مساعدي — Non-Human

مساعد ذكاء اصطناعي شخصي، خاص بيك انت بس. تطبيق أندرويد (APK) + بوت تيليجرام بنفس العقل.

## اللي بيعمله

| الميزة | فين | التفاصيل |
|---|---|---|
| محادثة بالعربي | APK + تيليجرام | Gemini أو OpenRouter — الموديلات المجانية بتتجرب بالترتيب تلقائيًا لحد ما واحد يرد |
| ذاكرة عنك | APK + تيليجرام | محفوظة على موبايلك / على السيرفر — قولي «افتكر إن...» أو `/remember` |
| صوت | APK | إدخال صوتي (ar-EG) + رد صوتي |
| فويس نوت | APK | سجّل رسالة صوتية في الشات (⏺) — بتتحفظ وتشتغل حتى بعد ما تقفل التطبيق، وبتتفرّغ وتترد عليها لو فيه مفتاح Gemini (v3.3) |
| توليد صور | APK + تيليجرام | مجاني بدون مفتاح (Pollinations) — `/img` في التيليجرام |
| موشن فيديو | APK | زوم سينمائي على صورك ويتصدّر WebM — على موبايلك، مجاني |
| فيديو AI | APK + تيليجرام | بيفتح Flow / Veo / Runway / Kling بحسابك (محتاج كريدت) |
| GitHub | APK | شوف الريبو وارفع ملفات بتوكن |
| تذكير | APK | إشعار نظام حتى لو التطبيق مقفول (v3.2) |

## الصراحة عن «Unlimited»

مفيش ذكاء اصطناعي مجاني بلا حدود فعلًا. اللي التطبيق بيعمله:

- **سلسلة بدائل**: لو موديل مجاني اتقفل أو اتضغط (429)، بيجرّب اللي بعده تلقائيًا.
- **مزودين مجانيين**: Gemini (مفتاح مجاني من AI Studio) + OpenRouter (موديلات `:free`).
- **الصور والموشن**: مجاني فعلًا وبدون حدود عملية.
- **الفيديو المولّد**: محتاج حساب + كريدت في Flow/Runway/Kling — مفيش فيديو AI مجاني بلا حدود.
- **تيليجرام**: البوت لازم يعيش على سيرفر شغال 24/7 — الـ APK لوحده مينفعش يبقى بوت (أندرويد بيقتل الخلفية).

## تشغيل الـ APK

1. من تبويب Actions في الريبو → حمّل `sabry-assistant-apk` من آخر تشغيل ناجح.
2. ثبّت الـ APK على موبايلك (فعّل «تثبيت من مصادر غير معروفة» لو طلب).
3. افتح الإعدادات: اختار المزود وحط مفتاحك المجاني:
   - Gemini: [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
   - OpenRouter: [openrouter.ai/keys](https://openrouter.ai/keys)
4. المفتاح بيتحفظ على موبايلك بس.

## تشغيل بوت التيليجرام

1. افتح @BotFather → `/newbot` → خد التوكن.
2. في مجلد `bot/`: انسخ `.env.example` إلى `.env` وحط `TELEGRAM_BOT_TOKEN` + مفتاح Gemini أو OpenRouter.
3. `npm install && npm start` على أي جهاز شغال 24/7 (كمبيوترك، VPS، استضافة Node مجانية).

## البناء محليًا (لو عندك Android SDK)

```bash
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

## الملفات

- `www/` — التطبيق نفسه (HTML/CSS/JS)
- `bot/` — بوت التيليجرام (Node.js + Telegraf)
- `.github/workflows/build-apk.yml` — بيبني الـ APK تلقائيًا على كل push

## السيرفر (المخ) — `server/` (جديد)

سيرفر Node.js بدون أي مكتبات، بيرد على `POST /chat`، وبيجرّب Gemini أولًا (افتراضي `gemini-3.8-flash`) وبعدين موديلات OpenRouter المجانية بالترتيب لحد ما واحد يرد. ده الـ backend الاختياري اللي التطبيق بيتصل بيه من إعداد «سيرفر خاص».

### النشر مجانًا على Render
1. حساب مجاني على [render.com](https://render.com) → New → Web Service → اربط الريبو ده.
2. Root directory: `server` — Plan: **Free** (فيه `render.yaml` جاهز).
3. Environment variables: `GEMINI_API_KEY` (مجاني من AI Studio) واختياري `OPENROUTER_API_KEY`.
4. خد الرابط زي `https://non-human-brain.onrender.com` وحطّه في التطبيق: إعدادات → «سيرفر خاص» → الرابط + `/chat`.

فحص السيرفر: `GET /health` بيرد `{ok:true,...}`.

## نسخة Native بديلة — `android-app/` (جديد)

نسخة أندرويد native (Java) مبنية ومختبرة: الـ APK جاهز جوه المجلد (`AI-Unlimited-Non-Human-v0.1.0.apk`) ومتفحص بالتوقيع. شات بشخصية «Non Human»، Gemini مباشر أو سيرفر خاص، حفظ المحادثة. دي بديل أخف من نسخة Capacitor — جرّب اللي يعجبك.
