import shutil
from contextlib import asynccontextmanager
from pathlib import Path
from threading import Lock
from uuid import uuid4

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from ai_pipeline import BolBridgePipeline, PipelineInitializationError

MAX_UPLOAD_SIZE = 5 * 1024 * 1024  # 5 MiB


BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
AUDIO_DIR = BASE_DIR / "generated_audio"

UPLOAD_DIR.mkdir(exist_ok=True)
AUDIO_DIR.mkdir(exist_ok=True)

pipeline = None
pipeline_error = None
pipeline_lock = Lock()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global pipeline, pipeline_error
    print("Starting BolBridge...")
    try:
        pipeline = BolBridgePipeline()
        print("BolBridge AI pipeline loaded successfully!")
    except PipelineInitializationError as exc:
        pipeline_error = str(exc)
        print(f"WARNING: AI pipeline could not be loaded: {exc}")
        print("The API will start but audio processing will be unavailable.")
        print("Ensure models are cached in HF_HOME or run with HF_HUB_OFFLINE=0 on first run.")
    except Exception as exc:
        pipeline_error = f"Unexpected error: {exc}"
        print(f"WARNING: Unexpected error loading AI pipeline: {exc}")
    yield
    pipeline = None
    pipeline_error = None


app = FastAPI(
    title="BolBridge API",
    description="Multilingual voice interpretation prototype",
    version="2.0.0",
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
        "status": "running",
        "ai_pipeline_status": "loaded" if pipeline else "unavailable"
    }


@app.get("/health")
def health():
    ready = pipeline is not None and getattr(pipeline, "_ready", False)
    return {
        "status": "ready" if ready else "degraded",
        "ai_pipeline_loaded": ready,
        "ai_pipeline_error": pipeline_error
    }


@app.post("/api/process-audio")
async def process_audio(
    file: UploadFile = File(...),
    source_language: str = Form(...),
    target_language: str = Form(...)
):
    if pipeline is None:
        error_msg = "AI pipeline is not available."
        if pipeline_error:
            error_msg += f" Reason: {pipeline_error}"
        raise HTTPException(503, error_msg)

    suffix = Path(file.filename or "").suffix.lower()

    if suffix not in {".wav", ".mp3", ".m4a", ".ogg", ".webm", ".mp4"}:
        raise HTTPException(400, "Unsupported audio format.")

    upload_path = UPLOAD_DIR / f"{uuid4().hex}{suffix}"

    try:
        # Enforce a 5 MiB upload limit while streaming data to disk
        total_written = 0
        chunk_size = 64 * 1024  # 64 KiB
        with upload_path.open("wb") as buffer:
            while True:
                chunk = file.file.read(chunk_size)
                if not chunk:
                    break
                total_written += len(chunk)
                if total_written > MAX_UPLOAD_SIZE:
                    # Remove partial file and abort
                    buffer.close()
                    upload_path.unlink(missing_ok=True)
                    raise HTTPException(413, "Uploaded file exceeds the 5 MiB size limit.")
                buffer.write(chunk)

        with pipeline_lock:
            result = pipeline.process_audio(
                upload_path,
                source_language,
                target_language
            )

        audio_url = None

        if result["audio_file"]:
            audio_path = Path(result["audio_file"]).resolve()

            if audio_path.parent != AUDIO_DIR.resolve():
                raise RuntimeError("Invalid generated audio path.")

            audio_url = f"/api/audio/{audio_path.name}"

        return {
            "success": True,
            "detected_language": result["detected_language"],
            "original_text": result["original_text"],
            "translated_text": result["translated_text"],
            "audio_url": audio_url,
            "timings": result["timings"]
        }

    except ValueError as exc:
        raise HTTPException(422, str(exc))

    except Exception as exc:
        print(f"Audio processing failed: {exc}")
        raise HTTPException(500, "Audio processing failed.")

    finally:
        upload_path.unlink(missing_ok=True)
        await file.close()


@app.get("/api/audio/{filename}")
def get_audio(filename: str):
    if not filename.startswith("bolbridge_output_") or not filename.endswith(".wav"):
        raise HTTPException(404, "Audio not found.")

    audio_path = AUDIO_DIR / filename

    if not audio_path.is_file():
        raise HTTPException(404, "Audio not found.")

    return FileResponse(
        audio_path,
        media_type="audio/wav",
        filename=filename
    )