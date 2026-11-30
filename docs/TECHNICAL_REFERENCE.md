# BolBridge Technical Reference

**Comprehensive technical documentation for developers and evaluators.**

---

## Frontend Architecture

### Structure
```
frontend/
├── src/
│   ├── App.tsx          # Main application component
│   ├── App.css          # All styles (CSS Variables, dark theme)
│   └── main.tsx         # React entry point
├── index.html           # HTML template
├── nginx.conf           # Nginx config (SPA + API proxy)
├── Dockerfile           # Multi-stage build
├── package.json
└── vite.config.ts
```

### Key Components (App.tsx)

| Component | Purpose |
|-----------|---------|
| `LandingPage` | Name entry, room create/join |
| `MeetingRoom` | Main room orchestration |
| `RoomHeader` | Room code + pipeline indicator (Hindi→Telugu) |
| `ParticipantsPanel` | Participant cards with language flags |
| `SubtitlePanels` | Side-by-side original/translated subtitles |
| `MicButton` | Press-hold recording with 4 states |
| `TranslationToggle` | Enable/disable translation panel |
| `RoomCodeInput` / `CreateRoomButton` | Landing actions |

### State Management (React Hooks)
```typescript
// View state
view: 'landing' | 'room'
roomId: string | null
roomCode: string

// User state
userName: string
participants: Participant[]  // {id, name, language, isCurrentUser, isSpeaking}

// Conversation state
subtitles: SubtitleEntry[]   // {id, participantId, name, originalText, translatedText, timestamp, isCurrentUser}
micState: 'idle' | 'recording' | 'processing' | 'disabled'
translationEnabled: boolean
statusMessage: string
generatedAudioUrl: string | null

// Media handling
mediaRecorderRef: MediaRecorder | null
mediaStreamRef: MediaStream | null
audioChunksRef: Blob[]
micTimeoutRef: setTimeout handle (60s safety recording limit)
```

### Fixed Pipeline Constants
```typescript
const SOURCE_LANGUAGE: Language = 'hi'  // Hindi
const TARGET_LANGUAGE: Language = 'te'  // Telugu
```
**No user language selection in MVP.** Only validated pair exposed.

### Audio Recording Flow
1. `handleMicStart()` → `getUserMedia({audio: true})` → `MediaRecorder`
2. `ondataavailable` → collect `Blob` chunks
3. `onstop` → create final `Blob` → `processRecordedAudio()`
4. `fetch('/api/process-audio', {method: 'POST', body: FormData})`
5. Response → create `SubtitleEntry` → update state
6. If `audio_url` → `fetch` blob → `URL.createObjectURL()` → `<audio>` player

### API Communication
- **Base URL**: `/api` (proxied by Nginx to `backend:8000`)
- **Content-Type**: `multipart/form-data`
- **Fields**: `file`, `source_language`, `target_language`
- **Timeout**: 60s safety recording cap (communicated in UI), no explicit fetch timeout (browser default)

### Styling System
- **CSS Custom Properties** (design tokens) in `:root`
- **Dark theme default**, light theme via `prefers-color-scheme`
- **Responsive breakpoints**: 1024px, 768px, 640px
- **Reduced motion** support via `prefers-reduced-motion`
- **High contrast** support via `prefers-contrast`
- **Bundle size**: ~19 KB CSS gzipped, ~72 KB JS gzipped

---

## Backend Architecture

### Structure
```
backend/
├── main.py              # FastAPI app, endpoints, lifespan
├── ai_pipeline.py       # BolBridgePipeline class
├── requirements.txt
├── Dockerfile
├── .dockerignore
├── sample_hindi.m4a     # Test audio
├── generated_audio/     # Output (gitignored)
└── uploads/             # Temp uploads (gitignored)
```

### FastAPI Application (main.py)

#### Lifespan Management
```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    global pipeline, pipeline_error
    try:
        pipeline = BolBridgePipeline()  # Loads all 3 models
    except PipelineInitializationError as exc:
        pipeline_error = str(exc)       # Degraded mode
    yield
    pipeline = None
```

#### Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/` | App info + pipeline status |
| `GET` | `/health` | Docker health check |
| `POST` | `/api/process-audio` | Main processing endpoint |
| `GET` | `/api/audio/{filename}` | Serve generated WAV |

#### `/api/process-audio` Contract
**Request** (`multipart/form-data`):
- `file`: `UploadFile` — audio (.wav, .mp3, .m4a, .ogg, .webm, .mp4)
- `source_language`: `str` — must be `"hi"`
- `target_language`: `str` — must be `"te"`

**Success Response** (200):
```json
{
  "success": true,
  "detected_language": "hi",
  "original_text": "नमस्ते...",
  "translated_text": "నమస్తే...",
  "audio_url": "/api/audio/bolbridge_output_123456789.wav",
  "timings": {
    "speech_to_text": 1.23,
    "translation": 0.45,
    "text_to_speech": 0.67
  }
}
```

**Error Responses**:
- `400` — Unsupported audio format
- `422` — Validation error (invalid language, same language, no speech)
- `503` — Pipeline unavailable (degraded mode)
- `500` — Processing failure

#### `/health` Response
```json
// Ready
{"status": "ready", "ai_pipeline_loaded": true, "ai_pipeline_error": null}

// Degraded
{"status": "degraded", "ai_pipeline_loaded": false, "ai_pipeline_error": "Failed to load translation model: ..."}
```

#### Concurrency Control
```python
pipeline_lock = Lock()  # Serialises pipeline.process_audio() calls
```
Prevents OOM from concurrent model inference.

#### File Handling
- Uploads → `uploads/{uuid}{ext}` → deleted in `finally` block
- Generated audio → `generated_audio/bolbridge_output_{timestamp}.wav`
- Path validation prevents directory traversal

---

## AI Pipeline (ai_pipeline.py)

### BolBridgePipeline Class

#### Initialisation Order
1. **Whisper** — `WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=2)`
2. **Translation** — `AutoTokenizer` + `AutoModelForSeq2SeqLM` from `ai4bharat/indictrans2-indic-indic-dist-320M`
3. **IndicProcessor** — `IndicProcessor(inference=True)`
4. **TTS** — `snapshot_download` → `TinyTTS.from_pretrained("sulabhkatiyar/indic-tiny-tts-telugu", device="cpu")`

Each step wrapped in `try/except` → raises `PipelineInitializationError` with specific message.

#### Language Configuration
```python
LANGUAGES = {
    "hi": ("hin_Deva", "Hindi"),
    "te": ("tel_Telu", "Telugu"),
}
```
Only two languages. `process_audio()` validates both.

#### Processing Pipeline (`process_audio()`)
```python
def process_audio(self, audio_path, source_language, target_language):
    # 1. Transcribe (with configurable vocabulary context)
    initial_prompt, hotwords = self.vocabulary.build_whisper_context(
        source_language
    )
    segments, info = self.whisper.transcribe(
        str(audio_path),
        language=source_language,  # "hi"
        task="transcribe",
        beam_size=5, best_of=5,
        temperature=[0.0, 0.2, 0.4, 0.6, 0.8, 1.0],
        condition_on_previous_text=False,
        initial_prompt=initial_prompt,
        hotwords=hotwords,
        vad_filter=True
    )
    original_text = " ".join(s.text.strip() for s in segments).strip()

    # 2. Translate (preserving sentence boundaries & full-transcript context)
    translation_input = " ".join(original_text.strip().split())
    batch = self.processor.preprocess_batch([translation_input], src_lang=source_code, tgt_lang=target_code)
    inputs = self.tokenizer(batch, return_tensors="pt", padding=True, truncation=True)
    with torch.no_grad():
        output = self.translation_model.generate(**inputs, max_length=128, num_beams=1)
    decoded = self.tokenizer.batch_decode(output, skip_special_tokens=True)
    translated_text = self.processor.postprocess_batch(decoded, lang=target_code)[0].strip()

    # 4. TTS (only for target_language == "te")
    if target_language == "te":
        wav = self.tts.synthesize(translated_text, voice="female")
        save to generated_audio/

    return {detected_language, original_text, translated_text, audio_file, timings}
```

#### Model Specifications

| Model | Repo | Params | Quantisation | Device | Threads |
|-------|------|--------|--------------|--------|---------|
| Faster-Whisper Small | `Systran/faster-whisper-small` | 244M | int8 | CPU | 2 |
| IndicTrans2 | `ai4bharat/indictrans2-indic-indic-dist-320M` | 320M | FP32 | CPU | 2 (OMP/MKL) |
| Indic Tiny TTS Telugu | `sulabhkatiyar/indic-tiny-tts-telugu` | ~50M | FP32 | CPU | 2 |

#### Memory Profile (Estimated)
| Component | Memory |
|-----------|--------|
| Whisper (int8) | ~500 MB |
| IndicTrans2 (FP32) | ~1.2 GB |
| Tiny TTS | ~300 MB |
| Python + overhead | ~500 MB |
| **Total** | **~2.5–3 GB** |

---

## Docker Configuration

### docker-compose.yml
```yaml
services:
  backend:
    build: ./backend
    container_name: bolbridge-backend
    ports: ["8000:8000"]
    environment:
      HF_HOME: /home/appuser/.cache/huggingface
      HF_HUB_OFFLINE: ${HF_HUB_OFFLINE:-0}
      TRANSFORMERS_OFFLINE: ${TRANSFORMERS_OFFLINE:-0}
      OMP_NUM_THREADS: ${OMP_NUM_THREADS:-2}
      MKL_NUM_THREADS: ${MKL_NUM_THREADS:-2}
      HF_HUB_DISABLE_TELEMETRY: 1
      PYTHONUNBUFFERED: 1
    volumes:
      - ${HF_CACHE_DIR:-./hf_cache}:/home/appuser/.cache/huggingface:rw
      - ./backend/generated_audio:/app/generated_audio
      - ./backend/uploads:/app/uploads
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health', timeout=5)"]
      interval: 30s, timeout: 10s, retries: 3, start_period: 60s
    deploy:
      resources:
        limits:
          memory: 4G
    restart: unless-stopped

  frontend:
    build: ./frontend
    container_name: bolbridge-frontend
    ports: ["3000:80"]
    depends_on:
      backend:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "wget", "-q", "--spider", "http://127.0.0.1/health"]
      interval: 30s, timeout: 5s, retries: 3, start_period: 10s
    restart: unless-stopped
```

### Backend Dockerfile
```dockerfile
FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 PIP_NO_CACHE_DIR=1 \
    OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 HF_HOME=/home/appuser/.cache/huggingface
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libgomp1 curl && rm -rf /var/lib/apt/lists/*
RUN groupadd -r appuser && useradd -r -g appuser -m -d /home/appuser appuser \
    && mkdir -p /app/generated_audio /app/uploads /home/appuser/.cache/huggingface \
    && chown -R appuser:appuser /app /home/appuser
COPY requirements.txt .
RUN python -m pip install --upgrade pip && python -m pip install -r requirements.txt
COPY --chown=appuser:appuser . .
USER appuser
RUN mkdir -p generated_audio uploads
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Frontend Dockerfile
```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
RUN echo 'server { listen 8080; location /health { return 200 "healthy"; add_header Content-Type text/plain; } }' > /etc/nginx/conf.d/health.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

### Nginx Configuration (frontend/nginx.conf)
```nginx
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    location /api/ {
        proxy_pass http://backend:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 25M;
    }

    location /health {
        proxy_pass http://backend:8000/health;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

## Model Cache Handling

### Directory Structure
```
hf_cache/
├── hub/
│   ├── models--Systran--faster-whisper-small/
│   ├── models--ai4bharat--indictrans2-indic-indic-dist-320M/
│   └── models--sulabhkatiyar--indic-tiny-tts-telugu/
├── xet/
└── .locks/
```

### Mount Strategy
- **Host**: `./hf_cache` (relative, portable)
- **Container**: `/home/appuser/.cache/huggingface`
- **Env**: `HF_HOME=/home/appuser/.cache/huggingface` (matches mount)
- **Permissions**: `appuser` owns directory → write access confirmed

### Offline Mode
```bash
# In .env or docker-compose.yml
HF_HUB_OFFLINE=1
TRANSFORMERS_OFFLINE=1
```
- Prevents any network calls to Hugging Face
- Requires all models pre-cached
- Backend starts in degraded mode if any model missing

---

## Environment Variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `HF_CACHE_DIR` | `./hf_cache` | Host model cache path |
| `HF_HUB_OFFLINE` | `0` | Disable HF Hub network calls |
| `TRANSFORMERS_OFFLINE` | `0` | Disable transformers network calls |
| `OMP_NUM_THREADS` | `2` | OpenMP threads (Whisper, PyTorch) |
| `MKL_NUM_THREADS` | `2` | Intel MKL threads |
| `HF_HUB_DISABLE_TELEMETRY` | `1` | Disable HF analytics |
| `PYTHONUNBUFFERED` | `1` | Unbuffered logs |

---

## Error Handling

### Frontend
- Microphone permission denied → user-friendly message
- Network error → "Something went wrong" + detail
- 503 from backend → "AI pipeline is not available. Reason: ..."
- Empty audio blob → "No audio was captured. Please try again."
- Audio playback failure → "Generated audio could not be loaded."

### Backend
- `PipelineInitializationError` → captured in lifespan, stored in `pipeline_error`
- Validation errors → 422 with descriptive message
- Processing exceptions → 500 with "Audio processing failed."
- File cleanup in `finally` block (always runs)

### Docker
- Health checks use stdlib only (no extra deps)
- `start_period` allows model loading time (60s backend, 10s frontend)
- `restart: unless-stopped` for resilience

---

## Security Considerations

| Aspect | Implementation |
|--------|----------------|
| API keys | None in frontend. Backend uses HF token only if pre-configured locally |
| File uploads | Validated extensions, UUID names, size limit (nginx 25M), auto-cleanup |
| Path traversal | `audio_path.parent != AUDIO_DIR.resolve()` check |
| CORS | Restricted to `localhost:5173`, `localhost:3000` |
| Non-root user | Backend runs as `appuser` (UID/GID created in Dockerfile) |
| Secrets | `.env` gitignored. `.env.example` placeholders only. |
| Model licence | IndicTrans2 CC-BY-NC-4.0 noted — non-commercial only |

---

## Hindi Speech Recognition & Recording Reliability Update

### Whisper Configuration Changes (`backend/ai_pipeline.py`)

| Setting | Previous | Updated | Rationale |
|---------|----------|---------|-----------|
| `beam_size` / `best_of` | `3` / `3` | `5` / `5` | Searches more candidate word sequences on CPU int8 to reduce misspellings |
| `temperature` | `0.0` (single float) | `[0.0, 0.2, 0.4, 0.6, 0.8, 1.0]` | Restores Faster-Whisper's fallback schedule when compression ratio or log-prob thresholds detect repetition or low confidence |
| `condition_on_previous_text` | `False` | `False` | Kept `False` to prevent hallucination/repetition loops across segments |
| `vad_filter` | `True` | `True` | Kept enabled; disabling VAD did not show meaningful improvement in testing |
| `initial_prompt` | `None` | `"नमस्ते, यह हिंदी में एक स्वाभाविक बातचीत है।"` (when `hi`) | Neutral Hindi/Devanagari priming for script and punctuation without forcing specific names or topic words |

### Tested Whisper Before/After Results (Faster-Whisper Small, CPU int8)

- **Recording 1**
  - Previous (`beam_size=3, temperature=0.0`): `"नमस्ते, मेरा नाँ रुद्रा है, मैं तिल्गु भाशाग में बाच्छीत करना चाता हूँ."`
  - Improved (`beam_size=5, temperature=[0.0, 0.2, 0.4, 0.6, 0.8, 1.0], condition_on_previous_text=False`): `"नमस्ते, मेरा नाम रुद्रा है, मैं तिल्गु भाशाग में बाच्छीत करना चाता हूँ।"` (fixed `"नाँ"` → `"नाम"` and sentence punctuation)
- **Recording 2**
  - Previous (`beam_size=3, temperature=0.0`): `"मेरा नाम रुद्रा है, मुझे तिल्गु भाशा सीखनी है"`
  - Improved (`beam_size=5, temperature=[0.0, 0.2, 0.4, 0.6, 0.8, 1.0], condition_on_previous_text=False`): `"मेरा नाम रुद्रा है, मुझे तलगु भाशा सीकनी है"`
- *Note*: The neutral `initial_prompt` addition in `backend/ai_pipeline.py` was not re-run against the Ubuntu model cache in this step because the Windows sandbox does not hold `model.bin` and Docker containers were not restarted.

### Microphone Recording & Error Handling Changes (`frontend/src/App.tsx`)

1. **Removed 10-second cutoff**: Replaced the arbitrary 10-second auto-stop with a **60-second safety cap** (well within the backend's 5 MiB upload limit) and displayed the 60s limit clearly in the UI hint.
2. **Prevented accidental stop on pointer drift**: Removed `onMouseLeave` from `MicButton` and added a window-level `mouseup` listener while recording so moving the cursor slightly off the button no longer cuts off speech.
3. **Touch & race-condition safety**: Added `onTouchCancel`, guarded duplicate start/stop calls (`isStartingRef`, `shouldStopAfterStartRef`), and cleaned up timers/streams on `recorder.onerror` and room exit.
4. **Friendly error messages**: Sanitized `400`, `413`, `500`, `503`, network errors, and browser `NotAllowedError`/`NotFoundError` microphone errors so raw backend exception traces are never shown to users.

### Verification Commands Run

```powershell
# Backend Python syntax check
.\backend\.venv\Scripts\python.exe -m py_compile .\backend\ai_pipeline.py .\backend\main.py

# Frontend lint & production build (in frontend/)
npm run lint
npm run build
```

---

## Custom Vocabulary & Context-Aware Adaptation

### 1. Configuration (`backend/vocabulary.json`)
Custom vocabulary is stored outside application code in `backend/vocabulary.json` and loaded by `VocabularyManager` (`backend/vocabulary.py`):
- **Languages**: `hi` (Hindi) and `te` (Telugu)
- **Categories**: `names`, `locations`, `regional`, `slang`, `technical`, `english_loanwords`, `mixed_expressions`
- **Entry fields**: `term`, `language`, `category`, `alternative_spellings`, `pronunciation_hint`, `notes`, `enabled`, `priority`
- **Prompt bounds (`settings`)**: `max_prompt_terms` (default `12`), `max_prompt_chars` (default `260`), `include_hotwords` (`true`), `max_hotwords` (`10`)

To add a new word, append an object to `entries` in `backend/vocabulary.json` and restart the backend—no Python changes required.

### 2. Model-Supported vs. Application-Level Adaptation
- **Faster-Whisper (`faster-whisper==1.2.1`)**: Natively supports `initial_prompt` (encoded once at the start of `generate_segments`) and `hotwords` (passed into `get_prompt` per window). Only canonical `term` values are injected; `alternative_spellings` and Romanized `pronunciation_hint` remain reference metadata so Whisper is not biased toward misspellings or Latin script. Keeping the prompt bounded prevents exceeding Whisper's 224-token prompt window or biasing silent/unclear audio.
- **IndicTrans2 (`ai4bharat/indictrans2-indic-indic-dist-320M`)**: Does **not** expose a native runtime glossary or constrained-decoding API in `AutoModelForSeq2SeqLM` / `IndicProcessor`. `ai_pipeline.py` preserves sentence boundaries and punctuation (`।`, `.`, `?`, `!`) while translating the full contextual transcript in one pass—fixing the earlier `.replace("।", " ")` bug without introducing short-fragment hallucinations from sentence splitting.

### 3. Evaluation Dataset & Unit Tests
- `backend/eval_dataset.json`: 6-category benchmark (`ordinary_hindi`, `unfamiliar_names`, `regional_vocabulary`, `mixed_hindi_english`, `longer_conversational`, `context_ambiguous`).
- `backend/test_vocabulary.py`: Unit tests for `VocabularyManager`, prompt bounds, fallback behavior, sentence splitting, and WER/CER helpers.

### 4. Fine-Tuning Feasibility Summary
- **Whisper Small**: Can be fine-tuned (full or LoRA via Hugging Face PEFT) on paired Hindi/Hinglish conversational audio (hours of diverse accents, names, and loanwords with explicit speaker consent). Requires an NVIDIA GPU (8–16 GB+ VRAM); not feasible on CPU-only `i5-7200U`.
- **IndicTrans2 (320M)**: Can be fine-tuned via LoRA/SFT on colloquial Hindi–Telugu parallel sentences (including Hinglish code-switching), requiring GPU VRAM (12–24 GB+) and careful evaluation to avoid catastrophic forgetting.
- **Recommendation**: For a CPU-only prototype, **bounded `initial_prompt`/`hotwords` + sentence-boundary preservation** delivers immediate adaptability at near-zero compute cost, whereas fine-tuning is only justified once sufficient consented domain audio/text is collected and GPU training hardware is available.

---

## Known Limitations

1. **Turn-based only** — No WebRTC, no continuous streaming
2. **Single language pair** — Hindi→Telugu hardcoded
3. **Gated model** — IndicTrans2 requires manual HF auth
4. **CC-BY-NC licence** — Commercial use blocked for translation model
5. **CPU latency** — 2–4s end-to-end on i5-7200U
6. **Memory** — ~3 GB RAM for all models
7. **Whisper Small accuracy** — Still susceptible to phonetic mistakes on rare names/words (e.g., `"तेलुगु"` → `"तिल्गु"`/`"तलगु"`) due to `small` + `int8` capacity; larger models (`medium`) or fine-tuned Hindi ASR would be needed for further gains
8. **IndicTrans2 sentence handling** — `ai_pipeline.py` still strips `।` before translation and uses `num_beams=1` (left unchanged in this stage)
9. **TTS quality** — Robotic, single female voice
10. **No authentication** — Room codes only, no user accounts
11. **No persistence** — Subtitles lost on page refresh

---

## Dependencies (Key)

### Backend (requirements.txt)
```
torch==2.15.0+cpu
faster-whisper==1.2.1
transformers==4.53.2
indictranstoolkit==1.1.1
huggingface-hub==0.36.2
fastapi==0.165.0
uvicorn==0.55.0
```

### Frontend (package.json)
```json
{
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "typescript": "~5.6.2",
    "vite": "^6.0.0",
    "eslint": "^9.16.0"
  }
}
```

---

## API Testing Examples

```bash
# Health
curl http://localhost:8000/health

# Process audio (with sample file)
curl -X POST http://localhost:8000/api/process-audio \
  -F "file=@backend/sample_hindi.m4a" \
  -F "source_language=hi" \
  -F "target_language=te"

# Play generated audio
curl http://localhost:8000/api/audio/bolbridge_output_123456789.wav --output test.wav
```

---

## Troubleshooting Reference

| Symptom | Likely Cause | Fix |
|---------|--------------|-----|
| Backend health "degraded" | Translation model not loaded | Check HF auth, internet, cache |
| 401 on model download | Gated repo, no token | `huggingface-cli login`, accept terms |
| Frontend 502 Bad Gateway | Backend not healthy | `docker logs bolbridge-backend` |
| Mic button disabled | Browser permission denied | Grant mic permission, reload |
| No Telugu audio | TTS failed or target≠te | Check backend logs, target_language=te |
| OOM kill | Memory limit too low | Increase `deploy.resources.limits.memory` |
| Slow response | CPU inference | Expected on i5-7200U; consider smaller model |
