# BolBridge Demo Checklist

**Complete this checklist before recording the demo video.**

---

## Application Readiness

- [ ] **Docker containers built and running**
  - [ ] `docker compose up --build` completes without errors
  - [ ] Backend container: `bolbridge-backend` — Status: **healthy**
  - [ ] Frontend container: `bolbridge-frontend` — Status: **healthy**
  - [ ] Backend logs show no critical errors

- [ ] **Model cache ready**
  - [ ] `hf_cache/` directory exists with model files
  - [ ] Whisper model cached: `models--Systran--faster-whisper-small`
  - [ ] TTS model cached: `models--sulabhkatiyar--indic-tiny-tts-telugu`
  - [ ] Translation model: **KNOWN BLOCKER** — gated, requires HF auth
  - [ ] If models unavailable: backend returns clear "degraded" status with explanatory error

- [ ] **Internet requirements understood**
  - [ ] First run: requires internet + HF authentication for translation model
  - [ ] Subsequent runs: can use `HF_HUB_OFFLINE=1` if models cached
  - [ ] Demo environment: document whether online or offline

---

## Microphone & Audio

- [ ] **Microphone permission granted**
  - [ ] Browser shows microphone permission for `localhost:3000`
  - [ ] Test: Open browser dev tools → Console → no permission errors

- [ ] **Microphone test recording**
  - [ ] Record 3-second test: "Testing one two three"
  - [ ] Playback works in browser
  - [ ] Audio level visible in OS sound settings

- [ ] **Hindi test recording prepared**
  - [ ] Practice phrase: "नमस्ते, मेरा नाम रुद्रा है। मैं तेलुगु भाषा में बात करना चाहता हूँ।"
  - [ ] Duration: 3–5 seconds (optimal for demo)
  - [ ] Clear pronunciation, minimal background noise
  - [ ] Backup: `backend/sample_hindi.m4a` available for API testing

---

## Translation & Output Verification

- [ ] **Translation output verified** (if models available)
  - [ ] Original Hindi text appears in left panel
  - [ ] Telugu translation appears in right panel
  - [ ] Telugu audio plays via `<audio>` player
  - [ ] Generated audio file non-zero bytes in `backend/generated_audio/`

- [ ] **Error handling verified** (if models unavailable)
  - [ ] Backend `/health` returns `"status": "degraded"`
  - [ ] Error message explains gated model requirement
  - [ ] Frontend shows user-friendly error in status message
  - [ ] No crash, no blank screen, no silent failure

---

## Screen Recording Setup

- [ ] **Screen recording software ready**
  - [ ] OBS Studio / Windows Game Bar (Win+G) / other configured
  - [ ] Recording area: browser window (1920x1080 or 1280x720)
  - [ ] Audio input: **system audio** (to capture Telugu TTS playback)
  - [ ] Microphone: **your voice** (for narration) — test levels

- [ ] **Browser notifications disabled**
  - [ ] Chrome/Edge: Settings → Privacy → Site Settings → Notifications → Block
  - [ ] Or use Incognito/Guest profile for clean recording

- [ ] **Desktop clutter removed**
  - [ ] Only BolBridge tab open
  - [ ] Taskbar auto-hidden or clean
  - [ ] No personal files, emails, chats visible
  - [ ] Wallpaper: neutral/clean

---

## Recording the Demo

- [ ] **Do a 30-second test recording first**
  - [ ] Verify video + audio captured correctly
  - [ ] Check microphone narration audible
  - [ ] Check system audio (Telugu TTS) captured
  - [ ] Playback test recording fully

- [ ] **Full demo recording (target ≤ 3 minutes)**
  - [ ] Follow DEMO_SCRIPT.md timing
  - [ ] If mistake: pause, redo section, edit later
  - [ ] Don't restart entire recording for small flubs

- [ ] **Final video playback verification**
  - [ ] Video plays start to end without glitches
  - [ ] Audio sync correct
  - [ ] Text readable at 720p (subtitle panels, code snippets)
  - [ ] Duration ≤ 3:00 (YouTube Shorts limit if applicable)

---

## YouTube Upload

- [ ] **Video file ready** (MP4, H.264, ≤ 3 min)
- [ ] **YouTube upload settings**
  - [ ] Title: "BolBridge — Hindi to Telugu Voice Translation Demo (Scaler × Wispr Flow Hackathon 2026)"
  - [ ] Visibility: **Unlisted** (or Public if preferred)
  - [ ] Description includes: GitHub repo link, tech stack, limitations
  - [ ] Tags: hackathon, voice-translation, hindi, telugu, indic-languages
  - [ ] No copyrighted music/content
  - [ ] Thumbnail: custom or auto-generated

- [ ] **Verify uploaded video**
  - [ ] Plays correctly on YouTube
  - [ ] Link accessible in incognito mode
  - [ ] Share link added to submission form

---

## Pre-Submission Final Checks

- [ ] GitHub repo public
- [ ] `docker compose up --build` works on fresh clone
- [ ] `.env.example` present with placeholders only
- [ ] No secrets in repo (`.env`, tokens, keys)
- [ ] README.md complete and accurate
- [ ] Demo video uploaded and link working
- [ ] Pitch deck PDF ready (max 30 pages)
- [ ] All hackathon submission fields filled

---

## Emergency Contacts / Notes

- If backend crashes: `docker compose restart backend`
- If frontend 502s: check backend health, then `docker compose restart frontend`
- If microphone fails: use `backend/sample_hindi.m4a` via API test as backup
- If models fail to load: demonstrate degraded mode honestly — it's a valid architectural feature

---

**Checklist completed by:** _______________
**Date:** _______________
**Demo video link:** _______________
