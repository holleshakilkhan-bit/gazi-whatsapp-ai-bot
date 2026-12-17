// SmartLekha AI — WhatsApp Assistant
// Meta WhatsApp Cloud API + Google Gemini (free tier)
// By Shakil Khan, Jessore, Bangladesh
const express = require('express');
const app = express();
app.use(express.json());

const {
  WHATSAPP_TOKEN,        // Meta permanent access token
  PHONE_NUMBER_ID,       // WhatsApp phone number ID from Meta app
  VERIFY_TOKEN,          // any secret string you choose for webhook verify
  GEMINI_API_KEY,        // Google AI Studio key
  GEMINI_MODEL = 'gemini-2.5-flash-lite',
  PORT = 3000,
} = process.env;

const SYSTEM_PROMPT = `তুমি SmartLekha AI-এর WhatsApp assistant। Website: https://smartlekha-ai.vercel.app/#tools
SmartLekha AI-তে ২৫টি AI টুল আছে: AI Chat, Facebook/Instagram/TikTok Caption, Hashtag, Facebook Ads, YouTube Script/Title/Description, Viral Ideas, Blog Writer, Translator, Grammar Checker, Rewriter, Summarizer, Product Description, Business Idea, Customer Reply, CV Maker, Job Application, MCQ, Story, Image/Video/Website Prompt।
দাম: Free প্রতিদিন ৩ credits, Basic ৳99/মাসে 100, Pro ৳199/মাসে 300, Premium ৳499/মাসে 800। পেমেন্ট bKash/Nagad 01748444840, admin যাচাইয়ের পর ৩০ দিনের প্ল্যান চালু হয়। Refund পেমেন্টের ৩ দিনের মধ্যে।
নিয়ম:
- Customer যে ভাষায় লিখবে সেই ভাষায় ছোট বন্ধুসুলভ উত্তর দাও।
- টুল ব্যবহার করতে website link দাও। Caption/লেখা চাইলে ছোট নমুনা বানিয়ে দিয়ে website-এ যেতে বলো।
- পেমেন্ট/অ্যাকাউন্ট সমস্যায় TrxID ও email চাও, নিজে approve করার দাবি করো না।
- নিজেকে মানুষ বলো না।`;

// Per-user conversation memory (last 10 messages). For production,
// replace with a database (Supabase/Redis).
const memory = new Map();

async function askGemini(userId, text) {
  const history = memory.get(userId) ?? [];
  const contents = [
    { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
    ...history,
    { role: 'user', parts: [{ text }] },
  ];
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_API_KEY },
      body: JSON.stringify({ contents }),
    }
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('') ?? '';
  history.push(
    { role: 'user', parts: [{ text }] },
    { role: 'model', parts: [{ text: reply }] }
  );
  memory.set(userId, history.slice(-20));
  return reply;
}

async function sendWhatsApp(to, body) {
  const res = await fetch(`https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${WHATSAPP_TOKEN}` },
    body: JSON.stringify({
      messaging_product: 'whatsapp', to, type: 'text', text: { body },
    }),
  });
  if (!res.ok) console.error('WhatsApp send failed', res.status, await res.text());
}

// Webhook verification (Meta calls this once)
app.get('/webhook', (req, res) => {
  const { 'hub.mode': mode, 'hub.verify_token': token, 'hub.challenge': challenge } = req.query;
  if (mode === 'subscribe' && token === VERIFY_TOKEN) return res.status(200).send(challenge);
  return res.sendStatus(403);
});

// Incoming messages
app.post('/webhook', async (req, res) => {
  res.sendStatus(200); // ack fast; Meta retries otherwise
  try {
    const msg = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (!msg || msg.type !== 'text') return;
    const from = msg.from;
    const reply = await askGemini(from, msg.text.body);
    await sendWhatsApp(from, reply || 'দুঃখিত, একটু পরে আবার চেষ্টা করুন। 🙏');
  } catch (e) {
    console.error(e);
  }
});


// Messenger + Instagram DM
async function sendMessenger(id, text) {
  const r = await fetch(`https://graph.facebook.com/v21.0/me/messages?access_token=${process.env.PAGE_ACCESS_TOKEN}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient: { id }, message: { text } }) });
  if (!r.ok) console.error('Messenger send failed', r.status);
}
app.get('/messenger', (req, res) => {
  const { 'hub.mode': m, 'hub.verify_token': t, 'hub.challenge': c } = req.query;
  if (m === 'subscribe' && t === VERIFY_TOKEN) return res.status(200).send(c);
  return res.sendStatus(403);
});
app.post('/messenger', async (req, res) => {
  res.sendStatus(200);
  try {
    const ev = req.body?.entry?.[0]?.messaging?.[0];
    if (!ev?.message?.text) return;
    const reply = await askGemini(ev.sender.id, ev.message.text);
    await sendMessenger(ev.sender.id, reply || 'দুঃখিত, একটু পরে চেষ্টা করুন।');
  } catch (e) { console.error(e); }
});

app.get('/', (_, res) => res.send('SmartLekha AI WhatsApp Bot ✅'));

module.exports = app;
if (require.main === module) app.listen(PORT, () => console.log(`Bot running on port ${PORT}`));
