# 🤖 Gazi Premium Fashion — WhatsApp AI Bot

Customer WhatsApp-এ মেসেজ দিলে AI নিজে উত্তর দেবে — বাংলা/Roman Bangla/English-এ,
অর্ডার নেওয়ার তথ্যসহ। Meta WhatsApp Cloud API + Google Gemini (free tier)।
By **Shakil Khan**, Jessore, Bangladesh 🇧🇩

## যা যা আছে
- 💬 AI sales assistant (Gazi Premium Fashion-এর জন্য সাজানো prompt)
- 🧠 প্রতি customer-এর conversation memory (শেষ ১০ মেসেজ)
- 🛒 অর্ডারের জন্য নাম/ঠিকানা/ফোন/সাইজ চায়
- 🚫 দাম বানিয়ে বলে না — না জানলে যাচাই করতে বলে

## Setup (একবারই)
1. [developers.facebook.com](https://developers.facebook.com) → Create App → **WhatsApp** product যোগ করো।
2. WhatsApp → API Setup থেকে **Phone Number ID** আর **Access Token** নাও।
   (নিজের নম্বর ব্যবহার করতে চাইলে নম্বরটা WhatsApp Business-এ register করতে হবে;
   test নম্বর দিয়েও শুরু করা যায়।)
3. [Google AI Studio](https://aistudio.google.com/apikey) থেকে Gemini API key নাও।
4. এই কোড deploy করো (Render/Railway/Vercel — free tier চলে):
   - Build: `npm install` · Start: `npm start`
   - Environment variables: `.env.example` দেখে বসাও।
5. Meta App → WhatsApp → Configuration → Webhook:
   - Callback URL: `https://your-app-url/webhook`
   - Verify Token: `.env`-এ দেওয়া `VERIFY_TOKEN`
   - Subscribe: **messages**
6. Test নম্বরে মেসেজ পাঠিয়ে দেখো — AI উত্তর দেবে! 🎉

## Local run
```bash
npm install
cp .env.example .env   # মান বসাও
npm start
```

## সতর্কতা
- Token/key কখনো GitHub-এ প্রকাশ করো না (`.env` gitignore করা আছে)।
- Meta-র নিয়ম: customer-এর শেষ মেসেজের ২৪ ঘণ্টার মধ্যে free-form উত্তর যায়;
  এর বাইরে template message লাগে।
