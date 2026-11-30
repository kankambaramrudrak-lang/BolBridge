import sys
import os
import time
from pathlib import Path

import torch
from faster_whisper import WhisperModel
from huggingface_hub import snapshot_download
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
from IndicTransToolkit import IndicProcessor

from vocabulary import VocabularyManager

STT_MODEL = "small"
TRANSLATION_MODEL = "ai4bharat/indictrans2-indic-indic-dist-320M"
TTS_MODEL = "sulabhkatiyar/indic-tiny-tts-telugu"

# Only Hindi → Telugu is validated and working for MVP.
# Other Indic languages are supported by IndicTrans2 but not tested with TTS.
LANGUAGES = {
    "hi": ("hin_Deva", "Hindi"),
    "te": ("tel_Telu", "Telugu"),
}


class PipelineInitializationError(Exception):
    """Raised when the AI pipeline fails to initialize due to missing models or other errors."""
    pass


class BolBridgePipeline:
    def __init__(self):
        torch.set_num_threads(2)
        self._ready = False
        self.vocabulary = VocabularyManager()

        print("Initializing BolBridge AI pipeline...")

        try:
            self.whisper = WhisperModel(
                STT_MODEL,
                device="cpu",
                compute_type="int8",
                cpu_threads=2
            )
        except Exception as exc:
            raise PipelineInitializationError(f"Failed to load Whisper model: {exc}")

        try:
            # Load translation model with Hugging Face authentication
            token = os.getenv("HF_TOKEN")
            if token:
                os.environ["HF_TOKEN"] = token
            elif os.getenv("HF_HUB_OFFLINE", "0") != "1":
                raise PipelineInitializationError(
                    "HF_TOKEN is required to download gated translation model. Set HF_TOKEN in .env."
                )
            self.tokenizer = AutoTokenizer.from_pretrained(
                TRANSLATION_MODEL,
                trust_remote_code=True,
                use_auth_token=token if token else None
            )
            self.translation_model = AutoModelForSeq2SeqLM.from_pretrained(
                TRANSLATION_MODEL,
                trust_remote_code=True,
                torch_dtype=torch.float32,
                use_auth_token=token if token else None
            ).to("cpu")
        except Exception as exc:
            raise PipelineInitializationError(f"Failed to load translation model: {exc}")

        try:
            self.processor = IndicProcessor(inference=True)
        except Exception as exc:
            raise PipelineInitializationError(f"Failed to load IndicProcessor: {exc}")

        try:
            print("Loading Telugu text-to-speech...")
            folder = snapshot_download(
                TTS_MODEL,
                local_files_only=os.getenv("HF_HUB_OFFLINE", "0") == "1",
                ignore_patterns=["onnx/*"]
            )

            sys.path.insert(0, folder)
            from indic_tiny_tts import TinyTTS

            self.tts = TinyTTS.from_pretrained(TTS_MODEL, device="cpu")
        except Exception as exc:
            raise PipelineInitializationError(f"Failed to load TTS model: {exc}")

        print("BolBridge AI pipeline is ready!")
        self._ready = True

    def process_audio(self, audio_path, source_language, target_language):
        audio_path = Path(audio_path)

        if source_language not in LANGUAGES:
            raise ValueError("Unsupported source language.")

        if target_language not in LANGUAGES:
            raise ValueError("Unsupported target language.")

        source_code = LANGUAGES[source_language][0]
        target_code = LANGUAGES[target_language][0]

        if source_language == target_language:
            raise ValueError("Choose two different languages.")

        print(f"Transcribing {LANGUAGES[source_language][1]} speech...")
        start = time.perf_counter()

        initial_prompt, hotwords = self.vocabulary.build_whisper_context(
            source_language
        )

        segments, info = self.whisper.transcribe(
            str(audio_path),
            language=source_language,
            task="transcribe",
            beam_size=5,
            best_of=5,
            temperature=[0.0, 0.2, 0.4, 0.6, 0.8, 1.0],
            condition_on_previous_text=False,
            initial_prompt=initial_prompt,
            hotwords=hotwords,
            vad_filter=True
        )

        original_text = " ".join(
            segment.text.strip() for segment in segments
        ).strip()

        stt_time = time.perf_counter() - start

        if not original_text:
            raise ValueError("No speech detected.")

        print("Original:", original_text)

        print(f"Translating to {LANGUAGES[target_language][1]}...")
        start = time.perf_counter()

        # Preserve sentence boundaries and punctuation (such as '।') while
        # translating the full contextual transcript in one pass.
        translation_input = " ".join(original_text.strip().split())

        batch = self.processor.preprocess_batch(
            [translation_input],
            src_lang=source_code,
            tgt_lang=target_code
        )

        inputs = self.tokenizer(
            batch,
            return_tensors="pt",
            padding=True,
            truncation=True
        )

        with torch.no_grad():
            output = self.translation_model.generate(
                **inputs,
                max_length=128,
                num_beams=1
            )

        decoded = self.tokenizer.batch_decode(
            output,
            skip_special_tokens=True
        )

        translated_text = self.processor.postprocess_batch(
            decoded,
            lang=target_code
        )[0].strip()

        translation_time = time.perf_counter() - start
        print("Translation:", translated_text)

        audio_file = None
        tts_time = 0.0

        if target_language == "te":
            print("Generating Telugu speech...")
            start = time.perf_counter()

            wav = self.tts.synthesize(translated_text, voice="female")

            output_dir = Path(__file__).resolve().parent / "generated_audio"
            output_dir.mkdir(parents=True, exist_ok=True)
            output_file = output_dir / f"bolbridge_output_{time.time_ns()}.wav"

            self.tts.save_wav(wav, str(output_file))
            audio_file = str(output_file)
            tts_time = time.perf_counter() - start

        return {
            "detected_language": info.language,
            "original_text": original_text,
            "translated_text": translated_text,
            "audio_file": audio_file,
            "timings": {
                "speech_to_text": round(stt_time, 2),
                "translation": round(translation_time, 2),
                "text_to_speech": round(tts_time, 2)
            }
        }