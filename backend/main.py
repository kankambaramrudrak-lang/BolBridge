
import shutil
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Lock
from uuid import uuid4

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from ai_pipeline import BolBridgePipeline

BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
AUDIO_DIR = BASE_DIR / "generated_audio"

UPLOAD_DIR.mkdir(exist_ok=True)
AUDIO_DIR.mkdir(exist_ok=True)

pipeline = None
pipeline_lock = Lock()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global pipeline

    print("Starting BolBridge AI backend...")
    pipeline = BolBridgePipeline()
    print("BolBridge backend is ready!")

    yield

    pipeline = None
    print("BolBridge backend stopped.")


app = FastAPI(
    title="BolBridge API",
    description="Hindi to Telugu voice translation API",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "app": "BolBridge",
        "message": "Speak your language. Understand everyone.",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "ready" if pipeline is not None else "loading",
        "ai_pipeline_loaded": pipeline is not None
    }


@app.post("/api/process-audio")
async def process_audio(file: UploadFile = File(...)):
    if pipeline is None:
        raise HTTPException(
            status_code=503,
            detail="AI pipeline is not ready."
        )

    suffix = Path(file.filename or "").suffix.lower()

    if suffix not in {".wav", ".mp3", ".m4a", ".ogg", ".webm", ".mp4"}:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio format."
        )

    upload_path = UPLOAD_DIR / f"{uuid4().hex}{suffix}"

    try:
        with upload_path.open("wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        with pipeline_lock:
            result = pipeline.process_audio(upload_path)

        audio_path = Path(result["audio_file"]).resolve()

        if audio_path.parent != AUDIO_DIR.resolve():
            raise RuntimeError("Generated audio path is invalid.")

        return {
            "success": True,
            "detected_language": result["detected_language"],
            "language_probability": result["language_probability"],
            "original_text": result["hindi_text"],
            "translated_text": result["telugu_text"],
            "audio_url": f"/api/audio/{audio_path.name}",
            "timings": result["timings"]
        }

    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    except Exception as exc:
        print(f"Audio processing failed: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Audio processing failed."
        )

    finally:
        upload_path.unlink(missing_ok=True)
        await file.close()


@app.get("/api/audio/{filename}")
def get_audio(filename: str):
    if not filename.startswith("bolbridge_output_") or not filename.endswith(".wav"):
        raise HTTPException(status_code=404, detail="Audio not found.")

    audio_path = AUDIO_DIR / filename

    if not audio_path.is_file():
        raise HTTPException(status_code=404, detail="Audio not found.")

    return FileResponse(
        audio_path,
        media_type="audio/wav",
        filename=filename
    )
