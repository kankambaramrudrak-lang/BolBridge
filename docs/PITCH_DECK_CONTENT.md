# BolBridge Pitch Deck Content

**Target: 25–30 slides**
**Audience: Hackathon evaluators (technical + product)**
**Tone: Honest, student-built, prototype — not startup pitch**

---

## Slide 1: Title
**BolBridge**
*Speak your language. Understand everyone.*
Scaler × Wispr Flow India Hackathon 2026 — Round 2
Theme: Everyday Access for All
**Rudra Kankambaram** — Solo Participant

---

## Slide 2: One-Line Pitch
**A voice-first interpreter room that lets Hindi and Telugu speakers talk to each other in their own languages — no typing, no app switching, just press and speak.**

---

## Slide 3: The Problem
**Language barriers are everyday friction in India.**
- 22 official languages, 100+ widely spoken
- 60% of Indians don't speak Hindi fluently
- English-only apps exclude millions

**Real scenarios:**
- Delivery partner can't confirm address with customer
- Migrant worker can't ask for help in new city
- Tourist gets lost, can't ask for directions
- Student in new state can't order food or book transport

---

## Slide 4: Real-World Examples
| Situation | Today | With BolBridge |
|-----------|-------|----------------|
| Zomato delivery in Hyderabad | Customer types in English, partner guesses | Customer speaks Hindi → Partner hears Telugu |
| Auto-rickshaw in Bangalore | Hand gestures, confusion | Passenger speaks Hindi → Driver hears Kannada* |
| Hospital visit in Chennai | Family member translates | Patient speaks Hindi → Doctor hears Tamil* |
| *Future languages — current prototype: Hindi ↔ Telugu only |

---

## Slide 5: Target Users
**Primary (MVP):**
- Hindi speakers visiting/living in Telugu regions
- Telugu speakers interacting with Hindi speakers

**Secondary (Post-MVP):**
- Domestic migrants (300M+ internal migrants in India)
- Tourists (10M+ foreign, 2B+ domestic trips/year)
- Gig workers (delivery, ride-hailing, services)
- Students & professionals relocating for education/work

---

## Slide 6: User Pain Points
1. **Typing is slow** — especially on phone keyboards in Indian scripts
2. **Google Translate requires copy-paste** — breaks conversation flow
3. **No voice output** — can't play translation to other person
4. **No shared context** — each person uses their own app
5. **Calls not supported** — WhatsApp/cellular audio not accessible

---

## Slide 7: Proposed Solution
**BolBridge = Shared interpreter room in the browser**
- Each person selects their language
- Join same room via 6-character code
- Press to speak → See translation → Hear translation
- Turn-based (MVP), streaming (future)

**Key differentiator:** Voice in → Voice out. No typing. Shared room.

---

## Slide 8: Product Overview
```
┌────────────────────────────────────────┐
│           BOLBRIDGE ROOM               │
├────────────────────────────────────────┤
│  Room: ABC123    🇮🇳 Hindi → 🇮🇳 Telugu │
├─────────────┬──────────────────────────┤
│ Participants│  Original — Hindi        │
│ 👤 Rudra    │  "नमस्ते, मेरा नाम..."   │
│ 👤 Demo User│                          │
├─────────────┼──────────────────────────┤
│             │  Translated — Telugu     │
│  [🎤 HOLD]  │  "నమస్తే, నా పేరు..."    │
│             │  [▶️ Play Telugu Audio]   │
└─────────────┴──────────────────────────┘
```

---

## Slide 9: User Journey
1. **Open BolBridge** → Landing page with clear pipeline: Hindi → Telugu
2. **Enter name** → "Rudra"
3. **Create Room** → Get code "ABC123" (or join existing)
4. **Share code** → Other person joins
5. **Press & Hold** → Speak naturally in Hindi
6. **Release** → See Hindi transcription + Telugu translation
7. **Play Audio** → Telugu voice plays for listener
8. **Repeat** → Back-and-forth conversation

---

## Slide 10: Demo Screenshots
**[Placeholder — Insert screenshots of:]**
1. Landing page with pipeline indicator
2. Room creation flow
3. Room interface with participants panel
4. Subtitle panels (Hindi + Telugu side by side)
5. Audio player with generated Telugu voice
6. Mobile responsive view

---

## Slide 11: System Architecture
```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Browser   │────▶│    Nginx    │────▶│  FastAPI    │
│  (React)    │     │  (Port 80)  │     │  (Port 8000)│
└─────────────┘     └─────────────┘     └──────┬──────┘
                                               │
                    ┌──────────────────────────┼──────────────────────────┐
                    ▼                          ▼                          ▼
            ┌───────────────┐          ┌───────────────┐          ┌───────────────┐
            │ Faster-Whisper│          │  IndicTrans2  │          │ Indic Tiny TTS│
            │   (STT)       │          │ (Translation) │          │    (TTS)      │
            │  CPU, int8    │          │  CPU, FP32    │          │   CPU, FP32   │
            └───────────────┘          └───────────────┘          └───────────────┘
                    │                          │                          │
                    └──────────────────────────┼──────────────────────────┘
                                               ▼
                                    ┌─────────────────────┐
                                    │  HF Model Cache     │
                                    │  (Persistent Vol)   │
                                    └─────────────────────┘
```

---

## Slide 12: Speech Recognition — Faster-Whisper
- **Model:** `Systran/faster-whisper-small` (244M params)
- **Quantisation:** int8 (4× smaller, 2× faster vs FP16)
- **Language:** Hindi (`hi`) — validated
- **Performance:** ~1–2s for 3–5s audio on i5-7200U CPU
- **Why:** CPU-optimised CTranslate2 backend, no GPU needed, good Indic support
- **Alternative considered:** Whisper.cpp (harder to integrate), Vosk (lower accuracy)

---

## Slide 13: Translation — AI4Bharat IndicTrans2
- **Model:** `ai4bharat/indictrans2-indic-indic-dist-320M` (320M params)
- **Coverage:** 22 Indic languages (all pairs)
- **Our use:** Hindi (hin_Deva) → Telugu (tel_Telu)
- **Why:** Best open-source Indic translation, handles script conversion
- **Challenge:** Gated repository — requires HF authentication + terms acceptance
- **Alternative:** mBART-50 (lower Indic quality), NLLB (larger, slower)

---

## Slide 14: Text-to-Speech — Indic Tiny TTS
- **Model:** `sulabhkatiyar/indic-tiny-tts-telugu`
- **Voice:** Female Telugu speaker
- **Size:** ~300 MB, CPU-friendly
- **Latency:** ~300ms for short sentences
- **Why:** Purpose-built for Indic TTS, lightweight, open licence
- **Alternative:** VITS/Coqui (heavier), gTTS (requires internet, not offline)

---

## Slide 15: Technology Stack
| Layer | Choice | Rationale |
|-------|--------|-----------|
| Frontend | React 19 + TypeScript + Vite | Modern, fast HMR, type safety |
| Styling | Plain CSS (CSS Variables) | Zero deps, dark theme, responsive, 19 KB gzipped |
| Backend | FastAPI + Uvicorn | Async, auto OpenAPI, fast |
| Containers | Docker + Compose | Reproducible, portable, hackathon requirement |
| Proxy | Nginx | SPA serving, API proxy, health endpoint |
| Models | HF Transformers + CTranslate2 | Standardised, offline-capable |

---

## Slide 16: Why These Technologies?
- **CPU-only** — Runs on 7th-gen i5, 16 GB RAM (my dev machine). No GPU cost.
- **Open-source models** — Zero API cost. Fits ₹0 budget constraint.
- **Docker** — Evaluator runs `docker compose up --build` and it works.
- **Offline-capable** — After first download, `HF_HUB_OFFLINE=1` runs air-gapped.
- **Minimal deps** — No LiveKit, WebRTC, SQLite, Redis — keeps prototype focused.

---

## Slide 17: Voice-First Interaction
**Not a chat app with translation bolted on.**

| Traditional App | BolBridge |
|----------------|-----------|
| Type → Translate → Copy → Paste → Send | Press → Speak → Auto translate → Hear |
| Visual only | Visual + Audio |
| Single user | Shared room (2+ participants) |
| Text-centric | Voice-centric |

**Design decisions:**
- Large mic button (140px) — thumb-friendly
- Visual states: idle 🎤 / recording 🔴 / processing ⏳
- Subtitle panels side-by-side (desktop) / stacked (mobile)
- Translation toggle for comprehension checking

---

## Slide 18: Privacy & Consent
- **No persistent storage** of audio or transcripts
- **Local processing** — models run in container, no cloud API calls
- **Ephemeral uploads** — deleted after processing
- **No user accounts** — room code only, no PII
- **Microphone permission** — explicit browser prompt, user-controlled
- **Future:** End-to-end encryption for streaming version

---

## Slide 19: Market Opportunity [RESEARCH NEEDED]
| Metric | Estimate | Source |
|--------|----------|--------|
| Internal migrants (India) | ~300M | Census 2011 / World Bank |
| Non-Hindi speakers | ~60% of population | Census 2011 |
| Gig workers needing translation | ~15M+ | NITI Aayog / Industry reports |
| Domestic tourists/year | ~2B trips | MoT India |
| **TAM (India voice translation)** | **₹[RESEARCH NEEDED] Cr** | — |
| **SAM (Hindi↔South India corridors)** | **₹[RESEARCH NEEDED] Cr** | — |

**Note:** Figures above are placeholder estimates. Need proper market research for final deck.

---

## Slide 20: Potential Adoption Channels
1. **B2C** — Direct app for migrants, travellers, students
2. **B2B2C** — Integrate into delivery/ride-hailing apps (Zomato, Swiggy, Uber, Rapido)
3. **Government** — Railway stations, hospitals, civic offices
4. **Education** — Language learning companion
5. **Enterprise** — Multilingual team communication

---

## Slide 21: Third-Party Dependencies
| Dependency | Licence | Cost | Risk |
|------------|---------|------|------|
| Faster-Whisper | MIT | Free | Low |
| IndicTrans2 | CC-BY-NC-4.0 | Free (non-commercial) | **Medium** — NC clause |
| Indic Tiny TTS | Apache-2.0 | Free | Low |
| Transformers | Apache-2.0 | Free | Low |
| FastAPI | MIT | Free | Low |
| React | MIT | Free | Low |

**Key risk:** IndicTrans2 is CC-BY-NC-4.0 (Non-Commercial). Commercial use requires separate licence from AI4Bharat.

---

## Slide 22: Model Availability & Licensing
| Model | Repo | Licence | Access | Size |
|-------|------|---------|--------|------|
| Faster-Whisper Small | Systran/faster-whisper-small | MIT | Public | ~450 MB |
| IndicTrans2 | ai4bharat/indictrans2-indic-indic-dist-320M | CC-BY-NC-4.0 | **Gated** | ~1.2 GB |
| Indic Tiny TTS Telugu | sulabhkatiyar/indic-tiny-tts-telugu | Apache-2.0 | Public | ~300 MB |

**Gated model blocker:** Requires manual HF terms acceptance + authentication. Not automatable.

---

## Slide 23: Operating Costs [RESEARCH NEEDED]
| Component | Dev (Local) | Cloud (Estimated) | Notes |
|-----------|-------------|-------------------|-------|
| Compute (CPU) | ₹0 (own hardware) | ₹[RESEARCH]/hr | c6i.large ~$0.10/hr |
| Model Storage | ~2 GB | ₹[RESEARCH]/mo | S3/EFS |
| Bandwidth | ₹0 | ₹[RESEARCH]/GB | Model downloads once |
| **Monthly (1000 users)** | **₹0** | **₹[RESEARCH NEEDED]** | **Placeholder** |

**Honest disclaimer:** No production cost analysis done. Prototype only.

---

## Slide 24: Technical Risks
1. **Model gating** — IndicTrans2 access not guaranteed long-term
2. **CC-BY-NC licence** — Blocks commercialisation without negotiation
3. **Whisper Small accuracy** — Names, accents, code-switching errors
4. **Translation quality** — IndicTrans2 good but not perfect; no post-editing
5. **TTS naturalness** — Tiny TTS is robotic; not human-parity
6. **CPU latency** — 2–4s end-to-end; not real-time feel
7. **Memory pressure** — 3 models + Python + container ≈ 3–4 GB RAM
8. **No streaming** — Turn-based UX limits conversational flow

---

## Slide 25: Current Limitations
- ✅ **Hindi → Telugu only** (validated)
- ❌ No English, Tamil, Bengali, Marathi, Kannada, etc.
- ❌ Turn-based, not streaming
- ❌ No actual phone/WhatsApp call integration
- ❌ Single voice (female) for TTS
- ❌ No speaker diarisation
- ❌ No offline model bundling (requires download on first run)
- ❌ Gated translation model = friction for evaluators
- ❌ CC-BY-NC licence on core translation model

---

## Slide 26: Future Roadmap
| Phase | Goal | Timeline |
|-------|------|----------|
| **MVP (Now)** | Hindi↔Telugu turn-based room | Hackathon submission |
| **v0.2** | Bidirectional in same room, more languages | 1–2 months |
| **v0.3** | WebRTC streaming for real-time calls | 3–4 months |
| **v1.0** | Mobile app (React Native), offline bundles | 6 months |
| **v2.0** | Speaker diarisation, group rooms, custom vocab | 12 months |

---

## Slide 27: Competitive Differentiation
| Feature | Google Translate | Microsoft Translator | BolBridge |
|---------|------------------|---------------------|-----------|
| Voice in → Voice out | ❌ | ❌ | ✅ |
| Shared room (2+ users) | ❌ | ❌ | ✅ |
| Fully offline capable | ❌ | ❌ | ✅ |
| Indic language focus | General | General | **Specialised** |
| Open-source models | ❌ | ❌ | ✅ |
| Zero API cost | ❌ (free tier limits) | ❌ (free tier limits) | ✅ |
| CC-BY-NC free for non-comm | N/A | N/A | ⚠️ (IndicTrans2) |

---

## Slide 28: Impact
**If this works at scale:**
- A delivery partner in Hyderabad confirms a Hindi address in Telugu — no failed delivery
- A migrant construction worker in Bangalore reports a safety issue in Hindi — supervisor understands in Kannada
- A tourist in Chennai asks for the nearest hospital in Hindi — auto driver replies in Tamil
- A student from Bihar in IIT Madras orders lunch in Hindi — canteen staff hears Telugu

**Language access = Economic access = Social inclusion**

---

## Slide 29: Conclusion
**BolBridge proves that a working, offline-capable, voice-first translator for Indian languages can run on a 7-year-old laptop — no cloud GPUs, no API keys, no ₹0 budget.**

**What we built:**
- Honest Hindi→Telugu pipeline (Whisper → IndicTrans2 → Tiny TTS)
- Clean React + FastAPI architecture in Docker
- Clear degraded mode when models unavailable
- 300+ lines of original code, no fake functionality

**What we need:**
- Your feedback on the prototype
- Guidance on IndicTrans2 licensing for future
- Ideas for real-world deployment partners

---

## Slide 30: Thank You / Contact
**BolBridge — Speak your language. Understand everyone.**

**Rudra Kankambaram**
📧 kankambramrudrak@gmail.com
🔗 GitHub: github.com/kankambaramrudrak-lang/BolBridge
🐳 `docker compose up --build` → http://localhost:3000

**Scaler × Wispr Flow India Hackathon 2026**
*Everyday Access for All*
