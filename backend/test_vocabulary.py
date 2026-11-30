import json
import unittest
from pathlib import Path

from vocabulary import VocabularyManager, split_sentences_preserve_punctuation


def word_error_rate(reference: str, hypothesis: str) -> float:
    ref_words = reference.strip().split()
    hyp_words = hypothesis.strip().split()
    if not ref_words:
        return 0.0 if not hyp_words else 1.0
    dp = [[0] * (len(hyp_words) + 1) for _ in range(len(ref_words) + 1)]
    for i in range(len(ref_words) + 1):
        dp[i][0] = i
    for j in range(len(hyp_words) + 1):
        dp[0][j] = j
    for i in range(1, len(ref_words) + 1):
        for j in range(1, len(hyp_words) + 1):
            cost = 0 if ref_words[i - 1] == hyp_words[j - 1] else 1
            dp[i][j] = min(
                dp[i - 1][j] + 1,
                dp[i][j - 1] + 1,
                dp[i - 1][j - 1] + cost,
            )
    return dp[-1][-1] / len(ref_words)


def char_error_rate(reference: str, hypothesis: str) -> float:
    ref_chars = list(reference.strip())
    hyp_chars = list(hypothesis.strip())
    if not ref_chars:
        return 0.0 if not hyp_chars else 1.0
    dp = [[0] * (len(hyp_chars) + 1) for _ in range(len(ref_chars) + 1)]
    for i in range(len(ref_chars) + 1):
        dp[i][0] = i
    for j in range(len(hyp_chars) + 1):
        dp[0][j] = j
    for i in range(1, len(ref_chars) + 1):
        for j in range(1, len(hyp_chars) + 1):
            cost = 0 if ref_chars[i - 1] == hyp_chars[j - 1] else 1
            dp[i][j] = min(
                dp[i - 1][j] + 1,
                dp[i][j - 1] + 1,
                dp[i - 1][j - 1] + cost,
            )
    return dp[-1][-1] / len(ref_chars)


class VocabularyTests(unittest.TestCase):
    def test_default_vocabulary_loads_and_bounds_prompt(self):
        mgr = VocabularyManager()
        self.assertGreater(len(mgr.entries), 0)

        hi_prompt, hi_hotwords = mgr.build_whisper_context("hi")
        self.assertIsNotNone(hi_prompt)
        self.assertLessEqual(len(hi_prompt), mgr.max_prompt_chars + 2)
        self.assertIsNotNone(hi_hotwords)
        self.assertLessEqual(len(hi_hotwords.split(", ")), mgr.max_hotwords)

        te_prompt, te_hotwords = mgr.build_whisper_context("te")
        self.assertIsNotNone(te_prompt)
        self.assertLessEqual(len(te_prompt), mgr.max_prompt_chars + 2)
        self.assertIsNotNone(te_hotwords)

    def test_missing_vocabulary_file_falls_back_safely(self):
        mgr = VocabularyManager(Path("nonexistent_vocab_file.json"))
        self.assertEqual(mgr.entries, [])
        prompt, hotwords = mgr.build_whisper_context("hi")
        self.assertIsNotNone(prompt)
        self.assertIsNone(hotwords)

    def test_sentence_splitting_preserves_punctuation(self):
        text = "नमस्ते, आप कैसे हैं? मैं आज घर पर हूँ। यह अच्छा है!"
        sentences = split_sentences_preserve_punctuation(text)
        self.assertEqual(
            sentences,
            [
                "नमस्ते, आप कैसे हैं?",
                "मैं आज घर पर हूँ।",
                "यह अच्छा है!",
            ],
        )

    def test_eval_dataset_structure_and_metrics(self):
        eval_path = Path(__file__).resolve().parent / "eval_dataset.json"
        data = json.loads(eval_path.read_text(encoding="utf-8"))
        samples = data.get("samples", [])
        categories = {s["category"] for s in samples}
        expected = {
            "ordinary_hindi",
            "unfamiliar_names",
            "regional_vocabulary",
            "mixed_hindi_english",
            "longer_conversational",
            "context_ambiguous",
        }
        self.assertEqual(categories, expected)
        self.assertEqual(word_error_rate("मेरा नाम", "मेरा नाम"), 0.0)
        self.assertEqual(char_error_rate("नमस्ते", "नमस्ते"), 0.0)


if __name__ == "__main__":
    unittest.main()
