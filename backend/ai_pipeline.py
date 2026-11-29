
import sys
import time
from pathlib import Path

import torch
from faster_whisper import WhisperModel
from huggingface_hub import snapshot_download
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
from IndicTransToolkit import IndicProcessor

STT_MODEL = "small"
TRANSLATION_MODEL = "ai4bharat/indictrans2-indic-indic-dist-320M"
TTS_MODEL = "sulabhkatiyar/indic-tiny-tts-telugu"


class BolBridgePipeline:

    def __init__(self):
        torch.set_num_threads(2)

        print("Initializing BolBridge AI pipeline...")

        # 1. Load Speech-to-Text
        print("\nLoading Faster-Whisper...")
        self.whisper = WhisperModel(
            STT_MODEL,
            device="cpu",
            compute_type="int8",
            cpu_threads=2
        )

        # 2. Load Translation Model
        print("\nLoading IndicTrans2...")
        self.tokenizer = AutoTokenizer.from_pretrained(
            TRANSLATION_MODEL,
            trust_remote_code=True
        )

        self.translation_model = (
            AutoModelForSeq2SeqLM.from_pretrained(
                TRANSLATION_MODEL,
                trust_remote_code=True,
                torch_dtype=torch.float32
            ).to("cpu")
        )

        self.processor = IndicProcessor(inference=True)

        # 3. Load Text-to-Speech
        print("\nLoading Telugu TTS...")
        folder = snapshot_download(
            TTS_MODEL,
            local_files_only=True,
            ignore_patterns=["onnx/*"]
        )

        sys.path.insert(0, folder)

        from indic_tiny_tts import TinyTTS

        self.tts = TinyTTS.from_pretrained(
            TTS_MODEL,
            device="cpu"
        )

        print("\nBolBridge AI pipeline is ready!")

    def process_audio(self, audio_path):
        audio_path = Path(audio_path)

        if not audio_path.is_file():
            raise FileNotFoundError(
                f"Audio file not found: {audio_path}"
            )

        print("\nTranscribing Hindi audio...")
        start = time.perf_counter()

        segments, info = self.whisper.transcribe(
            str(audio_path),
            language="hi",
            task="transcribe",
            beam_size=5,
            best_of=5,
            temperature=0.0,
            condition_on_previous_text=False,
            initial_prompt="समीर रायना। कॉमेडियन। पसंदीदा। हिंदी बातचीत।",
            vad_filter=True,
            vad_parameters={
                "min_silence_duration_ms": 500
            }
        )

        hindi_text = " ".join(
            segment.text.strip() for segment in segments
        ).strip()

        stt_time = time.perf_counter() - start

        if not hindi_text:
            raise ValueError("No Hindi speech detected.")

        # Correct known proper-name recognition variants.
        hindi_text = hindi_text.replace("समेर रायना", "समीर रायना")
        hindi_text = hindi_text.replace("समीर राइना", "समीर रायना")

        print("Hindi:", hindi_text)

        # Translate Hindi into Telugu
        print("\nTranslating into Telugu...")
        start = time.perf_counter()

        translation_input = hindi_text.replace("।", " ").strip()

        batch = self.processor.preprocess_batch(
            [translation_input],
            src_lang="hin_Deva",
            tgt_lang="tel_Telu"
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

        translations = self.processor.postprocess_batch(
            decoded,
            lang="tel_Telu"
        )

        telugu_text = translations[0]

        # Preserve the correct Telugu spelling of the known proper name.
        telugu_text = telugu_text.replace("సమ్మర్ రైనా", "సమీర్ రైనా")
        translation_time = time.perf_counter() - start

        print("Telugu:", telugu_text)

        # Generate Telugu speech
        print("\nGenerating Telugu speech...")
        start = time.perf_counter()

        wav = self.tts.synthesize(
            telugu_text,
            voice="female"
        )

        output_dir = Path(__file__).resolve().parent / "generated_audio"
        output_dir.mkdir(parents=True, exist_ok=True)
        output_file = output_dir / f"bolbridge_output_{time.time_ns()}.wav"

        self.tts.save_wav(wav, str(output_file))

        tts_time = time.perf_counter() - start

        print("\nProcessing completed!")

        return {
            "detected_language": info.language,
            "language_probability": info.language_probability,
            "hindi_text": hindi_text,
            "telugu_text": telugu_text,
            "audio_file": str(output_file),
            "timings": {
                "speech_to_text": round(stt_time, 2),
                "translation": round(translation_time, 2),
                "text_to_speech": round(tts_time, 2)
            }
        }
