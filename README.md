# BolBridge

**Speak your language. Understand everyone.**

A voice-first multilingual communication prototype for the Scaler × Wispr Flow India Hackathon 2026.

## Problem Statement

India has 22 officially recognised languages and hundreds of dialects. People frequently struggle to communicate across language barriers in everyday situations:

- Customers and delivery partners
- Migrants and local residents
- Travellers navigating new cities
- Students and professionals relocating for work
- Businesses serving multilingual customers

Existing translation apps require typing or work poorly with spoken conversation. BolBridge aims to bridge this gap with a voice-first approach.

## Solution

BolBridge is a turn-based interpreter room where participants select their preferred language, join a shared room, and speak naturally. The system:

1. Records a short spoken utterance
2. Converts speech to text (Hindi)
3. Translates text to the listener's language (Telugu)
4. Displays translated subtitles
5. Generates and plays translated audio (Telugu)

**Current validated pipeline: Hindi → Telugu**

## Target Users

- Hindi speakers communicating with Telugu speakers
- Anyone needing quick voice translation between these two languages
- Demo/evaluation context for hackathon submission

## How It Works

```
┌─────────────┐    ┌─────────────┐    ┌──────────────────┐    ┌─────────────┐    ┌─────────────┐
│   Speak     │───▶│  Whisper    │───▶│  IndicTrans2     │───▶│  Telugu TTS  │───▶│  Playback   │
│  (Hindi)    │    │  (STT)      │    │  (Translation)   │    │  (TTS)       │    │  (Telugu)   │
└─────────────┘    └─────────────┘    └──────────────────┘    └─────────────┘    └─────────────┘
```

1. **Speech Recognition**: Faster-Whisper Small (int8, CPU) transcribes Hindi audio
2. **Translation**: AI4Bharat IndicTrans2 translates Hindi → Telugu
3. **Text-to-Speech**: Indic Tiny TTS generates Telugu audio
4. **Frontend**: React + TypeScript interface with recording controls, subtitle panels, and audio playback

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                        Docker Compose                           │
├─────────────────────────┬───────────────────────────────────────┤
│      Frontend           │           Backend                     │
│  (Nginx + React)        │      (FastAPI + Python)               │
│   Port 3000             │      Port 8000                        │
│                         │                                       │
│  - Landing page         │  - /api/process-audio                 │
│  - Room interface       │  - /health                            │
│  - Recording controls   │  - /api/audio/{filename}              │
│  - Subtitle panels      │                                       │
│  - Audio playback       │  AI Pipeline:                         │
└─────────────────────────┘  - Faster-Whisper (STT)               │
                             - IndicTrans2 (Translation)          │
                             - Indic Tiny TTS (TTS)               │
                             - HF Model Cache (persistent volume)  │
```

## Technology Stack

| Layer | Technology | Why |
|-------|------------|-----|
| Frontend | React 19 + TypeScript + Vite | Modern, fast, type-safe |
| Styling | Plain CSS (CSS Variables) | Zero dependencies, dark theme, responsive |
| Backend | FastAPI + Uvicorn | Fast, async, automatic OpenAPI docs |
| Speech Recognition | Faster-Whisper (Small, int8) | CPU-optimised, good Hindi support |
| Translation | AI4Bharat IndicTrans2 | Best-in-class Indic language translation |
| TTS | Indic Tiny TTS (Telugu) | Lightweight, CPU-friendly, Telugu voice |
| Containerisation | Docker + Docker Compose | Reproducible, portable deployment |
| Reverse Proxy | Nginx | Serves SPA, proxies API calls |

## Current Supported Language Direction

| Source | Target | Status |
|--------|--------|--------|
| Hindi (hi) | Telugu (te) | ✅ Validated pipeline |

**Only Hindi → Telugu is validated.** Other language pairs are not tested and not exposed in the UI.

## Important Limitations

- **Turn-based only** — Not continuous real-time streaming. Press and hold to record, release to process.
- **Hindi → Telugu only** — No English, no other Indian languages in this prototype.
- **No actual call integration** — This is a browser-based room simulator, not a WhatsApp/cellular call bridge.
- **Gated model requirement** — The translation model (IndicTrans2) requires Hugging Face authentication and terms acceptance.
- **CPU-only inference** — Designed for Intel i5-7200U (2 cores, 16 GB RAM). No GPU required.
- **Prototype quality** — Whisper Small may misrecognise names/accents. Translation is not perfect.

## System Requirements

- Docker Desktop / Docker Engine + Docker Compose
- 4 GB+ RAM available for containers (backend limited to 4 GB)
- 5 GB+ disk space for model cache (one-time download)
- Internet access for first run (to download models)
- Microphone permission in browser

## Prerequisites

1. **Docker** — Install Docker Desktop (Windows/Mac) or Docker Engine + Compose (Linux)
2. **Hugging Face Account** — Required for gated model access:
   - Create account at https://huggingface.co
   - Accept terms for `ai4bharat/indictrans2-indic-indic-dist-320M`
   - Generate access token at https://huggingface.co/settings/tokens
   - Run `huggingface-cli login` locally, or set `HF_TOKEN` environment variable

## Installation

```bash
# Clone the repository
git clone https://github.com/kankambaramrudrak-lang/BolBridge.git
cd BolBridge

# Copy environment template
cp .env.example .env

# Edit .env if needed (HF_CACHE_DIR, HF_HUB_OFFLINE, etc.)
# No secrets required in .env for basic operation
```

## Environment Configuration

`.env.example` documents all variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `HF_CACHE_DIR` | `./hf_cache` | Local directory for model cache (bind-mounted) |
| `HF_HUB_OFFLINE` | `0` | Set to `1` after models are cached to run fully offline |
| `TRANSFORMERS_OFFLINE` | `0` | Same as above for transformers library |
| `OMP_NUM_THREADS` | `2` | CPU threads for OpenMP (matches i5-7200U) |
| `MKL_NUM_THREADS` | `2` | CPU threads for Intel MKL |
| `HF_HUB_DISABLE_TELEMETRY` | `1` | Disable HF telemetry network calls |
| `PYTHONUNBUFFERED` | `1` | Unbuffered Python output for Docker logs |

**No API keys or secrets are required in `.env` for the hackathon demo.**

## Quick Start

```bash
# Build and start (first run downloads models ~2-3 GB)
docker compose up --build

# Access the app
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# Health check: http://localhost:8000/health
```

**First run** will download models (requires internet and HF authentication for translation model). Subsequent runs can use `HF_HUB_OFFLINE=1`.

## How to Run the Application

1. **Start containers**:
   ```bash
   docker compose up --build
   ```

2. **Open frontend**: Navigate to http://localhost:3000

3. **Enter your name** on the landing page

4. **Create a room** or **join with a room code**

5. **Press and hold the microphone button** to record Hindi speech

6. **Release to process** — Wait for transcription, translation, and Telugu audio generation

7. **View results** — Original Hindi text and Telugu translation appear in subtitle panels. Telugu audio plays automatically.

## Health Verification

```bash
# Backend health
curl http://localhost:8000/health
# Expected: {"status": "ready", "ai_pipeline_loaded": true, "ai_pipeline_error": null}

# Frontend health (proxied)
curl http://localhost:3000/health
```

**Degraded mode** (models not loaded):
```json
{
  "status": "degraded",
  "ai_pipeline_loaded": false,
  "ai_pipeline_error": "Failed to load translation model: ..."
}
```

## Testing the Audio Pipeline

### With Models Available (Online Mode)
```bash
# Ensure HF_HUB_OFFLINE=0 in .env
docker compose up --build
# Backend will download/load models on startup
# Test via UI or API:
curl -X POST http://localhost:8000/api/process-audio \
  -F "file=@backend/sample_hindi.m4a" \
  -F "source_language=hi" \
  -F "target_language=te"
```

### Offline Mode (After Models Cached)
```bash
# Set HF_HUB_OFFLINE=1 in .env
docker compose up --build
# Runs without internet access
```

### Sample Audio Files
- `backend/sample_hindi.m4a` — Hindi test recording
- `backend/sample_hindi_2.m4a` — Additional test recording

## Model Downloads & Hugging Face Authentication

The pipeline requires three models:

| Model | Repository | Size | Access |
|-------|------------|------|--------|
| Faster-Whisper Small | `Systran/faster-whisper-small` | ~450 MB | Public |
| IndicTrans2 | `ai4bharat/indictrans2-indic-indic-dist-320M` | ~1.2 GB | **Gated** |
| Indic Tiny TTS Telugu | `sulabhkatiyar/indic-tiny-tts-telugu` | ~300 MB | Public |

**To access the gated translation model:**
1. Visit https://huggingface.co/ai4bharat/indictrans2-indic-indic-dist-320M
2. Click "Agree and access repository" (accept terms)
3. Authenticate via `huggingface-cli login` or set `HF_TOKEN` env var

Models are cached in `./hf_cache/` (bind-mounted to container at `/home/appuser/.cache/huggingface`).

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | App info and pipeline status |
| `GET` | `/health` | Health check (used by Docker) |
| `POST` | `/api/process-audio` | Process audio file → transcription + translation + TTS |
| `GET` | `/api/audio/{filename}` | Serve generated Telugu audio |

### `/api/process-audio` Request
- `file` (multipart): Audio file (.wav, .mp3, .m4a, .ogg, .webm, .mp4)
- `source_language` (form): `hi` (Hindi)
- `target_language` (form): `te` (Telugu)

### `/api/process-audio` Success Response
```json
{
  "success": true,
  "detected_language": "hi",
  "original_text": "नमस्ते, मेरा नाम रुद्रा है",
  "translated_text": "నమస్తే, నా పేరు రుద్ర",
  "audio_url": "/api/audio/bolbridge_output_123456789.wav",
  "timings": {
    "speech_to_text": 1.23,
    "translation": 0.45,
    "text_to_speech": 0.67
  }
}
```

### `/api/process-audio` Error Response (Degraded)
```json
{
  "detail": "AI pipeline is not available. Reason: Failed to load translation model: ..."
}
```

## Project Structure

```
BolBridge/
├── .env.example          # Environment template
├── .gitignore            # Excludes caches, uploads, generated files
├── docker-compose.yml    # Orchestration
├── README.md             # This file
├── backend/
│   ├── Dockerfile        # Python 3.12 slim, non-root user
│   ├── main.py           # FastAPI app, endpoints, lifespan
│   ├── ai_pipeline.py    # AI pipeline: Whisper + IndicTrans2 + TTS
│   ├── requirements.txt  # Python dependencies
│   ├── sample_hindi.m4a  # Test audio
│   ├── generated_audio/  # Output audio (gitignored)
│   └── uploads/          # Temp uploads (gitignored)
├── frontend/
│   ├── Dockerfile        # Multi-stage: Node build → Nginx
│   ├── nginx.conf        # SPA + API proxy + health endpoint
│   ├── src/
│   │   ├── App.tsx       # Main React app (landing + room)
│   │   ├── App.css       # Dark theme, responsive design
│   │   └── main.tsx      # Entry point
│   ├── index.html        # HTML template
│   ├── package.json      # Dependencies
│   └── dist/             # Production build (gitignored)
├── hf_cache/             # Model cache (gitignored)
└── docs/                 # Documentation (this folder)
    ├── DEMO_SCRIPT.md
    ├── DEMO_CHECKLIST.md
    ├── PITCH_DECK_CONTENT.md
    ├── TECHNICAL_REFERENCE.md
    └── SUBMISSION_READINESS_REPORT.md
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Backend health shows "degraded" | Translation model not loaded. Check HF authentication and internet access. |
| `401 Client Error` on model download | Accept terms at HF model page and run `huggingface-cli login`. |
| Frontend shows blank page | Check `docker logs bolbridge-frontend`. Ensure backend is healthy first. |
| Microphone not working | Browser requires HTTPS or localhost. Grant microphone permission. |
| Out of memory | Backend limited to 4 GB. Close other apps. Increase Docker memory limit if needed. |
| Slow transcription | CPU-only inference on i5-7200U takes ~1-3 seconds for short clips. |
| Telugu audio not playing | Translation model must load successfully. Check backend logs. |

## Future Improvements

- Real-time streaming (WebRTC/LiveKit) instead of turn-based
- Support for more Indian languages (Tamil, Bengali, Marathi, etc.)
- Bidirectional translation in same room
- Speaker diarisation for multi-participant rooms
- Mobile app (React Native / Capacitor)
- Offline-first with pre-bundled models
- Better Whisper model (medium/large) with GPU acceleration
- Confidence scoring and fallback handling

## Credits & Acknowledgements

- **Faster-Whisper** by Guillaume Klein — https://github.com/SYSTRAN/faster-whisper
- **IndicTrans2** by AI4Bharat — https://github.com/AI4Bharat/IndicTrans2
- **Indic Tiny TTS** by Sulabh Katiyar — https://github.com/sulabhkatiyar/indic-tiny-tts
- **Hugging Face** for model hosting
- **Scaler × Wispr Flow India Hackathon** for the opportunity

## Licence

MIT Licence — see LICENSE file (if added).

---

**Built for the Scaler × Wispr Flow India Hackathon 2026 — Round 2**
*Theme: Everyday Access for All*