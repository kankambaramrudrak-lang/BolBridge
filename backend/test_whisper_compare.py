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
    {"name": "Baseline", "beam_size": 5},
    {"name": "Greedy", "beam_size": 1},
]

for audio in files:
    print(f"\n{'=' * 55}")
    print("FILE:", audio.name)

    for config in configs:
        start = time.perf_counter()

        segments, info = model.transcribe(
            str(audio),
            language="hi",
            task="transcribe",
            beam_size=config["beam_size"],
            condition_on_previous_text=False,
            vad_filter=False
        )

        text = " ".join(
            segment.text.strip() for segment in segments
        )

        elapsed = time.perf_counter() - start

        print(f"\n{config['name']} ({elapsed:.2f}s)")
        print("Language:", info.language)
        print("Text:", text)
