from faster_whisper import WhisperModel
from pathlib import Path
import time

model = WhisperModel(
    "small",
    device="cpu",
    compute_type="int8",
    cpu_threads=2
)

files = [
    Path("sample_hindi.m4a"),
    Path("sample_hindi_2.m4a")
]

configs = [
    ("A - No prompt", None),

    (
        "B - Vocabulary prompt",
        "रुद्रा। तेलुगु। भाषा। बातचीत। सीखनी।"
    ),

    (
        "C - Natural context",
        "यह हिंदी बातचीत है। वक्ता अपना परिचय दे रहा है "
        "और तेलुगु भाषा सीखने की बात कर रहा है।"
    )
]

for audio in files:
    print("\n" + "=" * 60)
    print("FILE:", audio.name)

    for name, prompt in configs:
        start = time.perf_counter()

        segments, info = model.transcribe(
            str(audio),
            language="hi",
            task="transcribe",
            beam_size=5,
            condition_on_previous_text=False,
            initial_prompt=prompt,
            vad_filter=False
        )

        result = " ".join(
            segment.text.strip() for segment in segments
        )

        elapsed = time.perf_counter() - start

        print(f"\n{name} | {elapsed:.2f}s")
        print(result)

print("\nPROMPT COMPARISON COMPLETE")
