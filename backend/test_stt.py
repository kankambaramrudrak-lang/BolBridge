
from faster_whisper import WhisperModel

model = WhisperModel(
    "small",
    device="cpu",
    compute_type="int8"
)

for mode in ["auto", "hi"]:
    print(f"\n--- Language mode: {mode} ---")

    segments, info = model.transcribe(
        "backend/sample_hindi_2.m4a",
        language=None if mode == "auto" else "hi",
        task="transcribe",
        beam_size=5,
        condition_on_previous_text=False
    )

    print("Detected language:", info.language)
    print("Language probability:", info.language_probability)

    for segment in segments:
        print(segment.text)

print("\nTest complete!")
