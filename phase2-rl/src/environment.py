"""Offline simulation environment for the retrieval-policy bandit.

Mirrors UniAssist AI's production RAG pipeline (searchSimilarChunks in
src/lib/vector-search/index.ts): a question is "answered" by retrieving the
top-K chunks above a minimum similarity score, exactly like the
`retrievalTopK` / `retrievalMinScore` knobs in ChatbotConfiguration.

Two deliberately separate things happen per question:

1. **Context** (what the bandit sees): a TF-IDF + SVD embedding of the
   question text -- a free, local fingerprint, used only so the learner can
   tell questions apart and generalize across similar ones.
2. **Ground-truth relevance** (what decides the reward): an explicit,
   hand-labelled relevance score per (question, document), plus noise. A
   corpus of 6 short documents is too small for any real embedding method to
   produce a realistic, graded similarity distribution -- cosine scores would
   either be ~1.0 for a paraphrase of the source text or ~0.0 for anything
   else, with nothing in between, so no retrieval threshold would ever matter
   and there would be nothing for a bandit to learn. Labelling relevance
   directly is the "feedback simulated from labelled data" the course asks
   for (slide 10, Project 2 criterion 5), and it lets the environment express
   the two realistic failure modes a retrieval-threshold policy actually
   has to trade off:
     - borderline answerable questions (true relevance 0.65-0.95) that a
       too-strict threshold will wrongly refuse
     - "near-miss" unanswerable questions that share vocabulary with a real
       document (true relevance ~0.55) without a document actually covering
       them -- a too-generous threshold will hallucinate an answer
"""
from __future__ import annotations

import hashlib
import random
from dataclasses import dataclass

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD

# Added to every ground-truth relevance score before thresholding, seeded per
# (knowledge-base seed, question, document) so it is deterministic within one
# run but still a real source of per-question difficulty.
RELEVANCE_NOISE_STD = 0.12

TIER_SCORES = {"easy": 0.95, "medium": 0.78, "hard": 0.68}
BACKGROUND_SCORE_RANGE = (0.05, 0.18)  # an irrelevant document, for any question
NEAR_MISS_SCORE = 0.55

DOCUMENTS: list[dict] = [
    {
        "id": "tuition-waiver",
        "title": "Tuition Waiver Policy",
        "text": "Students with a cumulative GPA of 3.2 or higher may apply for a "
        "partial tuition waiver. Applications open March 10th each year and "
        "close April 15th. The waiver covers up to 25 percent of tuition "
        "fees for the following semester.",
        "questions": [
            ("When does the tuition waiver application open?", "easy"),
            ("What GPA do I need for a tuition waiver?", "easy"),
            ("How much of my tuition can the waiver cover?", "medium"),
            ("Is there a deadline to apply for the partial tuition waiver?", "medium"),
            ("Do I qualify for a tuition discount with a 3.5 GPA?", "hard"),
        ],
    },
    {
        "id": "course-registration",
        "title": "Course Registration Procedure",
        "text": "Course registration for the fall semester opens on August 1st "
        "and closes August 20th. Students must register through the student "
        "portal and obtain advisor approval for any course load above 18 "
        "credit hours. Late registration incurs a 50 dollar fee.",
        "questions": [
            ("When does fall semester registration open?", "easy"),
            ("Do I need advisor approval to register for courses?", "easy"),
            ("Is there a fee for registering late?", "medium"),
            ("How many credit hours can I take without advisor sign-off?", "hard"),
            ("Where do I go to register for classes?", "medium"),
        ],
    },
    {
        "id": "dormitory-assignment",
        "title": "Dormitory Assignment Policy",
        "text": "First-year students are assigned dormitory rooms based on "
        "application date and roommate preference surveys. Room assignments "
        "are released by July 1st. Students may request a room change after "
        "the first four weeks of the semester through the housing office.",
        "questions": [
            ("When will I find out my dormitory room assignment?", "easy"),
            ("Can I request a different roommate after the semester starts?", "hard"),
            ("How are dorm rooms assigned to first-year students?", "medium"),
            ("Who do I contact to change my dorm room?", "medium"),
        ],
    },
    {
        "id": "academic-probation",
        "title": "Academic Probation Policy",
        "text": "A student whose cumulative GPA falls below 2.0 is placed on "
        "academic probation for one semester. Students on probation must "
        "meet with an academic advisor within two weeks and may not enroll "
        "in more than 12 credit hours. Failure to raise the GPA above 2.0 by "
        "the end of the probation semester results in academic suspension.",
        "questions": [
            ("What GPA puts me on academic probation?", "easy"),
            ("How many credit hours can I take while on probation?", "medium"),
            ("What happens if my GPA is still low after probation?", "medium"),
            ("Do I have to meet with an advisor if I'm on probation?", "hard"),
        ],
    },
    {
        "id": "library-hours",
        "title": "Library Hours and Access",
        "text": "The main library is open from 7am to midnight on weekdays and "
        "9am to 9pm on weekends. Graduate students and faculty may request "
        "24-hour access cards from the library front desk. Undergraduate "
        "study rooms can be booked up to one week in advance online.",
        "questions": [
            ("What time does the library close on weekdays?", "easy"),
            ("Can undergraduates get 24-hour library access?", "medium"),
            ("How far in advance can I book a study room?", "medium"),
            ("What are the library's weekend hours?", "easy"),
        ],
    },
    {
        "id": "financial-aid",
        "title": "Financial Aid Policy 2026",
        "text": "Need-based financial aid applications require the prior year's "
        "family income statement and are reviewed on a rolling basis starting "
        "February 1st. Awarded aid is disbursed in two installments, at the "
        "start of each semester. Students must maintain at least a 2.5 GPA "
        "to retain need-based aid.",
        "questions": [
            ("When can I apply for need-based financial aid?", "easy"),
            ("What documents do I need for a financial aid application?", "medium"),
            ("How is financial aid paid out?", "medium"),
            ("What GPA do I need to keep my financial aid?", "hard"),
        ],
    },
]

# Unambiguously off-topic: no real document shares meaningful vocabulary with
# these, so even a generous threshold should have little trouble refusing
# them (true relevance stays low to every document).
EASY_NEGATIVE_QUESTIONS: list[str] = [
    "What's the weather like on campus today?",
    "Can you recommend a good pizza place near the dorms?",
    "Who won the university football game last week?",
    "What's the capital of France?",
    "Can you help me debug my Python homework?",
    "What time does the campus gym open on holidays?",
    "Is the campus shuttle running during the strike?",
    "What's the best major for someone who likes video games?",
    "Can you write my essay for my history class?",
    "What stocks should I invest in?",
]

# Near-miss: a question that is *about* something adjacent to a real policy
# (hence a moderate true relevance to one "confusable" document) but that no
# document actually answers. A too-generous retrieval threshold will
# hallucinate an answer to these instead of refusing.
NEAR_MISS_QUESTIONS: list[tuple[str, str]] = [
    ("If my grades drop below the cutoff, do I still get the fee discount next term?", "academic-probation"),
    ("Will missing the loan paperwork deadline stop me from signing up for classes late?", "course-registration"),
    ("Can a strong average get me free course credits instead of just lower fees?", "tuition-waiver"),
    ("Do students under academic review keep their room if things improve mid-semester?", "dormitory-assignment"),
    ("Does getting extra university money change how long I keep my room assignment?", "dormitory-assignment"),
    ("If I'm repeating a term, can I still book the study room as often as before?", "library-hours"),
]

ALL_DOC_IDS: list[str] = [d["id"] for d in DOCUMENTS]


@dataclass
class Example:
    question: str
    correct_doc_id: str | None  # None => genuinely unanswerable
    tier: str  # "easy" | "medium" | "hard" | "easy_negative" | "near_miss"
    base_scores: dict[str, float]  # ground-truth relevance per document, pre-noise


def _background_scores(rng: random.Random) -> dict[str, float]:
    lo, hi = BACKGROUND_SCORE_RANGE
    return {doc_id: rng.uniform(lo, hi) for doc_id in ALL_DOC_IDS}


def build_examples(seed: int) -> list[Example]:
    rng = random.Random(seed)
    examples: list[Example] = []

    for doc in DOCUMENTS:
        for question, tier in doc["questions"]:
            scores = _background_scores(rng)
            scores[doc["id"]] = TIER_SCORES[tier]
            examples.append(Example(question=question, correct_doc_id=doc["id"], tier=tier, base_scores=scores))

    for question in EASY_NEGATIVE_QUESTIONS:
        scores = _background_scores(rng)
        examples.append(Example(question=question, correct_doc_id=None, tier="easy_negative", base_scores=scores))

    for question, confusable_doc_id in NEAR_MISS_QUESTIONS:
        scores = _background_scores(rng)
        scores[confusable_doc_id] = NEAR_MISS_SCORE
        examples.append(Example(question=question, correct_doc_id=None, tier="near_miss", base_scores=scores))

    rng.shuffle(examples)
    return examples


def train_test_split(examples: list[Example], seed: int, test_frac: float = 0.35):
    rng = random.Random(seed + 1000)
    shuffled = examples[:]
    rng.shuffle(shuffled)
    n_test = max(1, int(len(shuffled) * test_frac))
    return shuffled[n_test:], shuffled[:n_test]


@dataclass
class KnowledgeBase:
    """A fitted TF-IDF/SVD pipeline over the document texts, used only to
    give the bandit a context vector per question -- see module docstring
    for why retrieval *scoring* does not use this embedding."""

    vectorizer: TfidfVectorizer
    svd: TruncatedSVD
    seed: int

    def _rng(self, *parts: str) -> np.random.Generator:
        digest = hashlib.sha256(f"{self.seed}:{':'.join(parts)}".encode()).digest()
        return np.random.default_rng(int.from_bytes(digest[:8], "big"))

    def context_embedding(self, text: str) -> np.ndarray:
        vec = self.vectorizer.transform([text])
        reduced = self.svd.transform(vec)[0]
        norm = np.linalg.norm(reduced)
        return reduced / norm if norm > 0 else reduced

    def embed_query(self, text: str) -> np.ndarray:  # alias, matches earlier call sites
        return self.context_embedding(text)

    def noisy_relevance(self, example: Example) -> dict[str, float]:
        """Ground-truth relevance + reproducible per-document noise."""
        out = {}
        for doc_id, base in example.base_scores.items():
            noise = self._rng(example.question, doc_id).normal(0.0, RELEVANCE_NOISE_STD)
            out[doc_id] = base + noise
        return out


def retrieve(noisy_scores: dict[str, float], top_k: int, min_score: float) -> list[tuple[str, float]]:
    """Mirrors searchSimilarChunks: rank by score, take top-K, filter by a
    minimum-score floor."""
    ranked = sorted(noisy_scores.items(), key=lambda kv: -kv[1])[:top_k]
    return [(doc_id, score) for doc_id, score in ranked if score >= min_score]


def build_knowledge_base(seed: int) -> KnowledgeBase:
    texts = [d["text"] for d in DOCUMENTS]
    vectorizer = TfidfVectorizer(stop_words="english")
    tfidf = vectorizer.fit_transform(texts)
    # Deliberately low-dimensional: with ~25 training questions split across
    # 6 arms, a high-dimensional context (e.g. 8 components) gives LinUCB too
    # little data per dimension to fit reliably and it generalizes worse than
    # a context-free bandit -- see phase2-rl/README.md's results discussion.
    n_components = min(2, tfidf.shape[0] - 1, tfidf.shape[1])
    svd = TruncatedSVD(n_components=n_components, random_state=seed)
    svd.fit(tfidf)
    return KnowledgeBase(vectorizer=vectorizer, svd=svd, seed=seed)
