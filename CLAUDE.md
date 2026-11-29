# BolBridge — Project Instructions

## 1. Project identity

Project: BolBridge  
Hackathon: Scaler × Wispr Flow India Hackathon — Round 2  
Theme: Everyday Access for All  
Developer: Solo participant  
Submission deadline: 30 November 2026, 11:59 PM IST.

BolBridge is a voice-first multilingual communication platform designed to help people communicate across language barriers.

Tagline: Speak your language. Understand everyone.

## 2. Problem and solution

People in India frequently struggle to communicate because they speak different languages.

Examples include:
- Customers and delivery partners.
- Migrants and local residents.
- Travellers.
- Students and professionals.
- Businesses and customers.

BolBridge aims to translate spoken conversations into each participant's preferred language, providing translated subtitles and audio.

## 3. Proposed MVP

Build an app-mediated interpreter room.

Core journey:
1. A participant selects their preferred language.
2. They create or join a room.
3. Another participant joins using a different language.
4. A participant records a short spoken utterance.
5. Speech is converted into text.
6. The text is translated into the listener's preferred language.
7. Translated subtitles are displayed.
8. Translated audio is played to the listener.

Initial target languages: Hindi, Telugu and English, subject to verified model support.

Use short, turn-based recordings for the MVP. Do not claim continuous real-time simultaneous translation.

## 4. Strict financial policy

The project budget is ₹0.

ABSOLUTELY DO NOT:
- Purchase API credits.
- Subscribe to paid services.
- Enable paid cloud hosting.
- Recommend automatic billing.
- Depend on temporary free credits for judge-facing functionality.

Prefer local, open-source models and tools.

Any hosted service must be verified as genuinely free for the intended usage, without hidden payment requirements or automatic charges.

Do not download large models or introduce external dependencies without first checking their hardware requirements, licence and feasibility.

If a free service has quotas or temporary credits, disclose that limitation.

## 5. Current hardware

Development machine:
- Windows 11.
- Intel Core i5-7200U.
- 2 CPU cores / 4 logical processors.
- 16 GB RAM.
- Intel HD Graphics 620 integrated GPU.

Consider CPU inference and memory limitations when recommending AI models.

## 6. Current technology setup

Already installed:
- VS Code.
- Docker Desktop.
- Docker Engine.
- Docker Compose.
- Node.js/npm (used for frontend setup).

Frontend:
- React.
- TypeScript.
- Vite.
- ESLint.

Proposed backend:
- Python.
- FastAPI.

Prefer simple architecture and minimal dependencies.

Do not add LiveKit, WebRTC, SQLite or other unnecessary services to the MVP unless a demonstrated requirement justifies them.

## 7. Hackathon requirements

The submission requires:

### GitHub
- Public repository.
- Application starts with `docker compose up --build`.
- Actual application interface must appear.
- At least approximately 300 lines of original hackathon code.
- No committed secrets.
- `.env.example` containing placeholders for environment variables.
- Application must start without a real `.env` file.
- Missing optional services must display an honest explanation.

### Demo
- Public or unlisted YouTube video.
- Maximum 3 minutes.
- Demonstrate genuine working functionality.

### Pitch deck
- PDF, maximum 30 pages.
- Problem and solution.
- Addressable market.
- Third-party dependencies, costs and risks.
- Go-to-market plan.

Verify the official submission instructions before final submission.

## 8. Development rules

1. Inspect the existing project before modifying files.
2. Work in small, logical stages.
3. Explain the purpose of significant changes.
4. Do not overwrite working code unnecessarily.
5. Do not introduce dependencies without explaining why.
6. Do not create fake speech recognition, translation or audio functionality.
7. Never claim an integration works unless it has been tested.
8. Run the relevant tests and production build after changes.
9. Report errors honestly.
10. Keep the application beginner-friendly and maintainable.

## 9. Security

- Never expose API keys in frontend code.
- Never commit secrets.
- Never use VITE_ prefixed variables for private API keys.
- Keep `.env` out of Git.
- Include `.env.example` where required.

## 10. Project progress

Completed:
- Docker Desktop installed.
- Docker Engine running.
- Docker CLI and Compose verified.
- BolBridge project folder created.
- React + TypeScript + Vite frontend initialised.
- ESLint selected.
- Dependencies installed.
- Vite development server successfully tested at localhost:5173.

Not yet completed:
- Actual BolBridge interface.
- Backend.
- Meeting room functionality.
- Speech recognition.
- Translation.
- Text-to-speech.
- Docker Compose production configuration.
- Tests.
- README.
- GitHub submission.
- Demo video.
- Pitch deck.

## 11. Important working agreement

The human developer is a beginner and wants to understand the project.

When implementing:
- Explain what you are changing.
- Give concise explanations of important technical decisions.
- Avoid dumping huge amounts of unexplained code.
- Do not silently make major architectural decisions.
- Ask before changing the agreed product scope.

Prioritise a small, genuinely functional product over an impressive but incomplete feature list.

The ultimate goal is a reliable, honest, zero-cost BolBridge prototype that satisfies the hackathon requirements and can be demonstrated successfully.