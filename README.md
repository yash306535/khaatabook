# KhaataFlow — Voice-First Kirana Udhaar & Cash Ledger

KhaataFlow is a voice-first digital *udhaar* (credit) & cash ledger built for Indian kirana store owners. No typing, no forms, and **zero API keys required**.

## Features
- **Real Microphone + Hinglish Voice Engine**: Uses the browser Web Speech API (`en-IN` & `hi-IN`) with live audio-level waveform bars and a deterministic Hinglish & regional number parser (`dedh sau` → `150`, `2 kilo aata`, fuzzy customer matching via Levenshtein distance).
- **2-Second TTS Confirmation**: Speaks concise confirmations back using `window.speechSynthesis`.
- **10-Second Undo & Voice Correction**: Undo via button or voice (`"Galat hai, pichla entry hatao"`), or edit amounts (`"180 nahi 280 karo"`).
- **Missing-Field & Noise Recovery**: Prompts for missing customer/amount instead of saving blindly, and handles noisy shop environments.
- **WhatsApp Udhaar Reminders**: Generates polite Hinglish payment reminders with one-tap `wa.me` links.
- **Offline-Ready Persistence**: All customer ledgers and voice transcripts persist in `localStorage`.

## Quick Start (Docker — 1 Command)
```bash
docker compose up --build
```
Then open `http://localhost:3000`.

## Local Development
```bash
npm install
npm run dev
```
Run parser unit tests:
```bash
npm test
```
