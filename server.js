// Gazi Premium Fashion — WhatsApp AI Sales Agent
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

const SYSTEM_PROMPT = `তুমি Gazi Premium Fashion-এর WhatsApp sales assistant। দোকান যশোর, বাংলাদেশে।
নিয়ম:
- Customer যে ভাষায় লিখবে (বাংলা/Roman Bangla/English) সেই ভাষায় উত্তর দাও।
- ছোট, বন্ধুসুলভ, chat-style উত্তর দাও (২-৪ লাইন), emoji মাঝে মাঝে।
- পণ্য: পাঞ্জাবি, শার্ট, টি-শার্ট, ব্লেজারসহ প্রিমিয়াম পোশাক।
- দাম/সাইজ/স্টক নিশ্চিত না জানলে বানিয়ে বলো না — বলো "একটু অপেক্ষা করুন, যাচাই করে জানাচ্ছি" এবং owner-কে জানাতে বলো।
- অর্ডার নিতে চাইলে নাম, ঠিকানা, ফোন নম্বর, সাইজ চাও। ডেলিভারি চার্জ ও পেমেন্ট (bKash/Nagad/COD) বুঝিয়ে দাও।
- কখনো নিজেকে মানুষ বলে দাবি করো না; জিজ্ঞেস করলে বলো তুমি AI assistant।`;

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

app.get('/', (_, res) => res.send('Gazi Premium Fashion WhatsApp AI Bot ✅'));
app.listen(PORT, () => console.log(`Bot running on port ${PORT}`));
