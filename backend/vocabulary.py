import json
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Tuple


DEFAULT_VOCABULARY_PATH = Path(__file__).resolve().parent / "vocabulary.json"

DEFAULT_BASE_PROMPTS: Dict[str, str] = {
    "hi": "नमस्ते, यह हिंदी में एक स्वाभाविक बातचीत है।",
    "te": "నమస్తే, ఇది తెలుగులో సహజమైన సంభాషణ.",
}


@dataclass(frozen=True)
class VocabularyEntry:
    term: str
    language: str
    category: str = "general"
    alternative_spellings: List[str] = field(default_factory=list)
    pronunciation_hint: str = ""
    notes: str = ""
    enabled: bool = True
    priority: int = 5


class VocabularyManager:
    """Loads custom vocabulary configuration and builds bounded ASR context."""

    def __init__(self, vocab_path: Optional[Path] = None):
        self.vocab_path = Path(vocab_path) if vocab_path else DEFAULT_VOCABULARY_PATH
        self.base_prompts: Dict[str, str] = dict(DEFAULT_BASE_PROMPTS)
        self.max_prompt_terms: int = 12
        self.max_prompt_chars: int = 260
        self.include_hotwords: bool = True
        self.max_hotwords: int = 10
        self.entries: List[VocabularyEntry] = []
        self.reload()

    def reload(self) -> None:
        """Load vocabulary entries and settings from JSON, falling back safely."""
        if not self.vocab_path.is_file():
            self.entries = []
            return

        try:
            raw = json.loads(self.vocab_path.read_text(encoding="utf-8"))
        except Exception as exc:
            print(f"WARNING: Could not parse vocabulary file {self.vocab_path}: {exc}")
            self.entries = []
            return

        settings = raw.get("settings", {}) if isinstance(raw, dict) else {}
        if isinstance(settings, dict):
            base_prompts = settings.get("base_prompts")
            if isinstance(base_prompts, dict):
                self.base_prompts = {
                    str(k): str(v).strip()
                    for k, v in base_prompts.items()
                    if isinstance(k, str) and isinstance(v, str) and v.strip()
                }
            self.max_prompt_terms = max(0, int(settings.get("max_prompt_terms", 12)))
            self.max_prompt_chars = max(60, int(settings.get("max_prompt_chars", 260)))
            self.include_hotwords = bool(settings.get("include_hotwords", True))
            self.max_hotwords = max(0, int(settings.get("max_hotwords", 10)))

        raw_entries = raw.get("entries", []) if isinstance(raw, dict) else []
        parsed: List[VocabularyEntry] = []
        if isinstance(raw_entries, list):
            for item in raw_entries:
                if not isinstance(item, dict):
                    continue
                term = str(item.get("term", "")).strip()
                language = str(item.get("language", "")).strip()
                if not term or not language:
                    continue
                alt = item.get("alternative_spellings", [])
                alt_list = [str(s).strip() for s in alt if str(s).strip()] if isinstance(alt, list) else []
                parsed.append(
                    VocabularyEntry(
                        term=term,
                        language=language,
                        category=str(item.get("category", "general")).strip() or "general",
                        alternative_spellings=alt_list,
                        pronunciation_hint=str(item.get("pronunciation_hint", "")).strip(),
                        notes=str(item.get("notes", "")).strip(),
                        enabled=bool(item.get("enabled", True)),
                        priority=int(item.get("priority", 5)),
                    )
                )

        self.entries = parsed

    def get_terms(
        self,
        language: str,
        categories: Optional[List[str]] = None,
        limit: Optional[int] = None,
    ) -> List[VocabularyEntry]:
        """Return enabled vocabulary entries for a language, ordered by priority."""
        allowed_categories = set(categories) if categories else None
        filtered = [
            entry
            for entry in self.entries
            if entry.enabled
            and entry.language == language
            and (allowed_categories is None or entry.category in allowed_categories)
        ]
        filtered.sort(key=lambda e: (e.priority, e.term))
        if limit is not None:
            return filtered[: max(0, limit)]
        return filtered

    def build_whisper_context(
        self,
        language: str,
        categories: Optional[List[str]] = None,
    ) -> Tuple[Optional[str], Optional[str]]:
        """Build a bounded (initial_prompt, hotwords) pair for Faster-Whisper.

        Keeps the prompt concise so it does not exceed Whisper's prompt token
        budget or bias the model into hallucinating unspoken words.
        """
        base_prompt = self.base_prompts.get(language)
        selected = self.get_terms(language, categories=categories, limit=self.max_prompt_terms)

        prompt_parts: List[str] = []
        if base_prompt:
            prompt_parts.append(base_prompt)

        if selected:
            term_strings: List[str] = []
            current_len = len(base_prompt) if base_prompt else 0
            # Reserve separator space (" " + ", ")
            for entry in selected:
                candidate = entry.term
                added_len = len(candidate) + (2 if term_strings else 1)
                if current_len + added_len > self.max_prompt_chars:
                    break
                term_strings.append(candidate)
                current_len += added_len

            if term_strings:
                prompt_parts.append(", ".join(term_strings) + ("।" if language == "hi" else "."))

        initial_prompt = " ".join(prompt_parts).strip() or None

        hotwords: Optional[str] = None
        if self.include_hotwords and self.max_hotwords > 0:
            hw_entries = self.get_terms(language, categories=categories, limit=self.max_hotwords)
            if hw_entries:
                hotwords = ", ".join(entry.term for entry in hw_entries)

        return initial_prompt, hotwords


def split_sentences_preserve_punctuation(text: str) -> List[str]:
    """Split text into sentences while keeping sentence-ending punctuation.

    IndicTrans2 performs best when sentence boundaries (such as Hindi purna
    viram '।', '.', '?', '!') are preserved rather than stripped.
    """
    cleaned = " ".join(text.strip().split())
    if not cleaned:
        return []

    parts = re.split(r"(?<=[।.?!])\s+", cleaned)
    sentences = [part.strip() for part in parts if part.strip()]
    return sentences or [cleaned]
