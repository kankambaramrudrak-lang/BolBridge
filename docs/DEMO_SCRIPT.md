# BolBridge Demo Script

**Target Duration: 3 minutes (180 seconds)**
**Style: Natural, student presenting own project — not corporate**

---

## Demo Flow Overview

| Time | Section | Duration |
|------|---------|----------|
| 0:00–0:20 | Opening & Problem | 20s |
| 0:20–0:40 | Who Benefits & Why It Matters | 20s |
| 0:40–1:30 | Live Demonstration | 50s |
| 1:30–2:00 | Technical Pipeline Explanation | 30s |
| 2:00–2:20 | Honest Limitations | 20s |
| 2:20–2:55 | Future Roadmap & Impact | 35s |
| 2:55–3:00 | Closing | 5s |

---

## Detailed Script

### 0:00–0:20 — Opening & Problem (20s)

> "Hi, I'm Rudra. This is BolBridge — a voice-first translator for Indian languages.
>
> Here's the problem: India has 22 official languages. I'm from a Hindi-speaking background. When I travel to Hyderabad or Bangalore, I can't talk to auto drivers, delivery partners, or shopkeepers who speak Telugu or Kannada. Existing apps make you type. But in real life — on a noisy street, carrying bags, in a hurry — nobody wants to type."

**Visual**: Show landing page with "Speak your language. Understand everyone." tagline. Point out the Hindi→Telugu pipeline indicator.

---

### 0:20–0:40 — Who Benefits & Why It Matters (20s)

> "This affects millions daily. Delivery partners can't confirm addresses. Migrant workers can't ask for help. Tourists get lost. Students in new cities feel isolated.
>
> BolBridge isn't trying to replace human interpreters. It's for those everyday moments where you just need to be understood — right now, in your own voice."

**Visual**: Briefly show the landing page note: "Current AI support: Record Hindi speech to receive a Telugu translation and generated Telugu voice."

---

### 0:40–1:30 — Live Demonstration (50s)

> "Let me show you. I'll create a room, speak in Hindi, and you'll see Telugu subtitles and hear Telugu voice."

**Actions** (narrate as you do them):
1. **Enter name**: "Rudra" → Click "Create Room" (5s)
2. **Room loads** — Point out: "Room code ABC123. I'm the Hindi speaker. There's a simulated Telugu participant." (5s)
3. **Translation toggle** — "Translation is ON by default." (2s)
4. **Press and hold mic button** — Speak clearly in Hindi:
   > "नमस्ते, मेरा नाम रुद्रा है। मैं तेलुगु भाषा में बात करना चाहता हूँ।"
   (Hold for ~3 seconds, release) (10s)
5. **Wait for processing** — "Whisper transcribes... IndicTrans2 translates... Tiny TTS generates Telugu voice." (15s)
6. **Show results** — Point to panels:
   - Left: "Original — Hindi: नमस्ते, मेरा नाम रुद्रा है..."
   - Right: "Translated — Telugu: నమస్తే, నా పేరు రుద్ర..."
   - **Play Telugu audio** — Click play button on generated audio player (8s)

**If model unavailable (degraded mode)**:
> "The translation model requires Hugging Face authentication which isn't configured in this demo environment. But the architecture is working — you can see the health endpoint returns a clear error explaining exactly what's missing. In a real deployment with model access, this completes end-to-end."

---

### 1:30–2:00 — Technical Pipeline Explanation (30s)

> "Under the hood, three open-source models run locally on CPU:
>
> 1. **Faster-Whisper Small** — Quantised to int8, transcribes Hindi in ~1 second on a laptop CPU.
> 2. **IndicTrans2 by AI4Bharat** — The best open model for Indian language translation. 320M parameters, handles Devanagari to Telugu script.
> 3. **Indic Tiny TTS** — Lightweight Telugu voice synthesis, female voice, ~300ms.
>
> All containerised with Docker. Frontend is React + TypeScript served by Nginx. Backend is FastAPI. Model cache persists across restarts. No GPU needed — runs on my 7th-gen i5 with 16 GB RAM."

**Visual**: Optionally show backend health endpoint JSON or docker-compose.yml snippet.

---

### 2:00–2:20 — Honest Limitations (20s)

> "What this is NOT:
> - Not real-time streaming — it's turn-based, press-to-talk.
> - Not all Indian languages — only Hindi→Telugu is validated.
> - Not a WhatsApp or phone call integration — this is a browser room prototype.
> - Not perfect — Whisper Small misrecognises some names. Translation isn't flawless.
> - The translation model is gated — you need HF access and terms acceptance.
>
> This is a hackathon prototype. The goal was a working, honest slice — not a fake demo with hardcoded results."

---

### 2:20–2:55 — Future Roadmap & Impact (35s)

> "Where this goes next:
> - Real-time streaming with WebRTC for actual calls
> - More languages — Tamil, Bengali, Marathi, Kannada
> - Bidirectional rooms where everyone hears their own language
> - Mobile app for offline use with pre-bundled models
> - Speaker diarisation for group conversations
>
> The impact: a delivery partner in Hyderabad confirms a Hindi address in Telugu. A migrant worker in Bangalore asks for directions. A student in Chennai orders food. Language shouldn't be a barrier to everyday access."

---

### 2:55–3:00 — Closing (5s)

> "BolBridge — Speak your language. Understand everyone. Thank you."

---

## Backup Plan (If Live Demo Fails)

1. **Pre-recorded screen capture** (30s) showing successful run
2. **Screenshots** of subtitle panels and audio player
3. **Health endpoint JSON** proving backend architecture works
4. **Explain the gated model blocker** honestly — evaluators appreciate transparency

---

## Speaking Tips

- **Pace**: ~140 words/minute. Don't rush.
- **Eye contact**: Look at camera, not screen.
- **Energy**: Genuine excitement, not sales pitch.
- **If something breaks**: "That's the prototype life. Here's what should happen..." — pivot gracefully.
- **No jargon without explanation**: "int8 quantisation" → "compressed model for CPU speed"

---

## Demo Environment Checklist (Pre-Record)

- [ ] Docker containers running (`docker compose up --build`)
- [ ] Models cached (or know degraded mode message)
- [ ] Microphone permission granted in browser
- [ ] Screen recording software ready (OBS / Windows Game Bar)
- [ ] Browser notifications disabled
- [ ] Desktop clean, only BolBridge tab open
- [ ] Test recording plays back correctly
- [ ] Backup video file exported and verified
