# Phase 2: UniAssist AI learns from feedback

**Course:** Selected Topics in Software Engineering (Transformers and
Reinforcement Learning), Addis Ababa University — Ruth Tamiru
**Deliverable:** Project 2 (25%), due 1 December 2026, 23:59
**Continues:** Project 1 — [UniAssist AI](../README.md), the RAG-based
university FAQ assistant in the repository root.

## Team

> Course rule (slide 13): "Teams of 2–3." This team currently lists 5 people
> — worth confirming with the instructor whether that's acceptable, since it
> exceeds what the course outline states.

| Name | Role |
| --- | --- |
| Biruk Mulatu | Lead — see "Task distribution" below for the full scope |
| _fill in (Member 2)_ | README verification & fact-checking |
| _fill in (Member 3)_ | Cross-machine reproduction check |
| _fill in (Member 4)_ | Video segment: explains bandits/LinUCB on camera |
| _fill in (Member 5)_ | Video recording, editing, and upload |

## Task distribution

Work is split by difficulty: the lead owns everything that requires deep,
end-to-end understanding of the project (and is therefore accountable for
all of it), while each other member owns one well-scoped, independently
checkable task. Every member still needs to appear and speak in the demo
video (course rule, slide 13: "Every member contributes and appears in the
video") — that's built into the assignments below, not optional.

**Biruk Mulatu — everything requiring full project understanding:**
- Writes and delivers the full video script's technical sections (Section 3:
  live app demo; Section 4: code walkthrough of `src/arms.py`, `reward.py`,
  `bandits.py`/LinUCB, `environment.py`'s design rationale, and the
  reward-hacking guard-rail test) — see `VIDEO_PRESENTATION_SCRIPT.md` in
  the personal study notes (not part of this repo's submission).
- Explains the honest "neither bandit beat the fixed baseline" result and
  the bias-variance finding (Results section below) — the most nuanced part
  of the whole deliverable, and the one most likely to get follow-up
  questions.
- Is the fallback for all technical Q&A the team can't answer individually.
- Final `git push` and submission before the 1 Dec 2026, 23:59 deadline.
- Integrates whatever the four members below produce into one coherent
  submission.

**Member 2 — README verification & fact-checking (simplest):**
- Read this README top to bottom. Cross-check every number in the Results
  table against `experiments/results/summary.csv` and
  `experiments/results/seed_results.csv`. Fix typos/formatting. Report
  anything that doesn't match — don't just assume it's correct.

**Member 3 — cross-machine reproduction check (simplest):**
- On a different laptop than Biruk's: clone the repo, run the "How to run"
  steps below (`python3 -m venv .venv`, `pip install -r requirements.txt`,
  `pytest`, `python experiments/run_experiment.py`). Confirm 17/17 tests
  pass and the printed summary numbers match this README. Report any
  environment-specific issues (OS, Python version, etc.).

**Member 4 — video segment: bandits/LinUCB explainer (simplest):**
- Prepares and delivers ONE short, rehearsed segment of the demo video:
  explaining in plain language what a contextual bandit is and what LinUCB
  does (a simple analogy is enough — accuracy matters more than depth here).
  Satisfies the "appears in the video" requirement with a bounded, low-risk
  speaking part.

**Member 5 — video recording & upload (simplest):**
- Owns the non-technical logistics: screen recording setup, recording each
  person's segment, basic trimming/editing into one 8–10 minute video,
  uploading it unlisted, and pasting the final link into the "Demo video"
  section below once ready.

## The problem

UniAssist AI's production RAG pipeline (`src/lib/vector-search/index.ts`,
`src/app/api/chat/route.ts`) retrieves document chunks with **one fixed,
global setting** for every question: `ChatbotConfiguration.retrievalTopK`
and `retrievalMinScore` (currently 5 and 0.6 — see the repo root's
`prisma/schema.prisma` and `DEVELOPMENT_PROGRESS.md`, which already flags
this threshold as "calibrated from one tiny test document" and in need of
re-tuning). But not every question needs the same retrieval setting:

- A question that's clearly, unambiguously in the knowledge base can be
  answered cheaply and strictly (few chunks, high score floor).
- A question that's genuinely out of scope should be refused outright — a
  bot that retrieves *something* for every question, however irrelevant,
  will fabricate an answer instead of saying "I don't know."
- A borderline, legitimately answerable question phrased unusually might be
  missed entirely by a threshold tuned for the common case.

This is exactly the course's own suggested pairing for a RAG assistant
(slide 11 of the course outline): *"Learns how many chunks to retrieve and
when to say 'I don't know'."* Project 2 asks: can a bandit that picks the
retrieval setting **per question** do better than the one fixed setting
UniAssist AI uses today?

## Decisions, reward, and learner (criteria 1–3)

**Decision** (`src/arms.py`): one of 6 discrete `(top_k, min_score)` "arms."
Arm 0 is UniAssist AI's actual production default. The others range from
`ultra_strict` (top_k=1, min_score=0.85) to `very_generous` (top_k=10,
min_score=0.25).

**Reward** (`src/reward.py`): correct minus cost, per the course's own
definition. Given the question's true answerability (from labelled ground
truth) and what the chosen arm actually retrieves:

| Outcome | Reward |
| --- | --- |
| Answerable, correct document retrieved | **+1.0** |
| Answerable, refused | −1.0 (missed a real answer) |
| Answerable, wrong document retrieved | −2.0 (confidently wrong) |
| Unanswerable, correctly refused | **+1.0** |
| Unanswerable, answered anyway | −2.0 (fabricated an answer) |

minus `0.03 × top_k` every time, regardless of outcome (retrieval/compute
cost). Hallucinating is penalized twice as hard as a safe refusal, which is
penalized twice as hard as a missed answer — mirroring why UniAssist AI's
real system prompt (`src/lib/ai/prompts.ts`) is built to refuse rather than
guess: a wrong fact about tuition dates or GPA cutoffs is worse than an
honest "I don't know."

**Learners** (`src/bandits.py`): `FixedPolicy` (the baseline — always arm 0),
`EpsilonGreedyBandit` (context-free, ε=0.1), and `LinUCBBandit` — **the
contextual bandit from this chapter's assigned key paper**, Li, Chu,
Langford & Schapire (2010), *A Contextual-Bandit Approach to Personalized
News Article Recommendation*. The context is a low-dimensional TF-IDF/SVD
embedding of the question (see "Why the environment is synthetic" below for
why it's deliberately only 2-dimensional).

## Offline evaluation (criterion 5)

No real users are involved. `src/environment.py` builds a small synthetic
university knowledge base (6 policy documents in the same domain as
UniAssist AI: tuition, registration, dorms, probation, library, financial
aid) with:

- **Answerable questions**, each hand-labelled "easy," "medium," or "hard"
  (true relevance to its correct document: 0.95 / 0.78 / 0.68).
- **Easy-negative questions**, unambiguously off-topic (true relevance ~0.1
  to everything).
- **Near-miss questions** — genuinely unanswerable, but deliberately
  constructed to be *about* something adjacent to a real policy (true
  relevance ~0.55 to one "confusable" document) — the realistic hard case a
  too-generous threshold will fail on.

`src/evaluation.py` trains each policy online for 20 epochs over a 65% train
split (reshuffled each epoch — simulating a deployed bot accumulating
feedback on the same ~25 kinds of recurring question over time, which is
far more realistic than a one-off bigger labelled set), then evaluates the
**frozen** policy once on the untouched 35% held-out test split. This is the
"feedback simulated from labelled data... no real users needed" evaluation
the course asks for.

### Why the environment is synthetic, not real embeddings

An early version of this environment computed retrieval scores directly
from TF-IDF/SVD cosine similarity, the same way `searchSimilarChunks` does
in production (with Gemini embeddings). It didn't work: with only 6 short
documents, TF-IDF has nowhere near enough vocabulary to produce a graded
similarity distribution — true matches scored ~0.95+ and everything else
scored ~0.1, with nothing in between, so **no retrieval threshold between
those extremes ever behaved differently**, and there was nothing for any
bandit to learn (confirmed empirically — see git history on this file).
The fix: separate *what the bandit sees* (a TF-IDF/SVD fingerprint, used
only so it can tell questions apart) from *what decides the reward* (an
explicit, hand-labelled relevance score + reproducible noise, seeded per
`(knowledge-base seed, question, document)`). This is a legitimate
labelled-data simulation, and it is the only way a corpus this small can
express the actual trade-off the production threshold has to make.

## Results: comparison over 5 seeds (criterion 4)

```
python experiments/run_experiment.py
```

| Policy | Mean test reward | Hallucination rate | Grounding accuracy |
| --- | --- | --- | --- |
| Fixed baseline (production default) | **+0.579 ± 0.153** | 0.155 | 0.953 |
| Epsilon-greedy (context-free) | +0.518 ± 0.259 | 0.132 | 0.939 |
| LinUCB (contextual) | +0.488 ± 0.205 | 0.215 | 0.873 |
| Reward-hacking demo (always most generous) | **−0.329 ± 0.315** | **0.840** | 1.000 |

(mean ± standard deviation across seeds 0–4; see
`experiments/results/seed_results.csv` for every run and
`experiments/plots/` for the charts.)

**Honest finding: neither bandit beats the fixed baseline's raw average
reward here.** We expected a per-question retrieval policy to outperform
one global setting; it didn't, and the failure analysis is informative in
its own right:

- The production default (arm 0) is already close to the best single arm
  for *most* questions in this small, synthetic knowledge base — there
  isn't much headroom for a context-dependent policy to exploit, and both
  learners spend part of their budget exploring worse arms.
- LinUCB's context dimensionality matters a lot: an earlier run with 8 SVD
  components gave LinUCB *worse* hallucination rates (up to 0.29–0.40) than
  with 2 components (0.215) — with only ~25 training questions split six
  ways across arms, a higher-dimensional linear model overfits noise in the
  context rather than learning a useful rule. This is the classic
  bias-variance trade-off the course's RL I chapter covers, observed
  directly rather than just asserted.
- `epsilon_greedy`, despite having *no* context at all, achieves a
  **lower** hallucination rate than the fixed baseline (0.132 vs. 0.155)
  for a comparable reward — some evidence that learning from feedback, even
  without per-question information, can trade a little grounding accuracy
  for meaningfully safer refusal behavior.
- This connects directly to the production app's own documented gap (see
  `../DEVELOPMENT_PROGRESS.md`: *"Retrieval threshold (0.6) is calibrated
  from one tiny test document — re-tune `retrievalMinScore` ... once real
  documents are loaded"*): a single global setting is a reasonable starting
  point precisely because the real knowledge base is still small. We'd
  expect a contextual policy's advantage to grow as the knowledge base
  grows and question difficulty becomes more heterogeneous.

## Reward-hacking analysis and guard-rail test (criterion 6)

**How the tool could score well without being useful:** a policy that
always picks the most generous retrieval arm (`src/reward_hacking.py`'s
`AlwaysAnswerPolicy`) never refuses. On a reward design or knowledge base
that weighted "missed answers" more heavily relative to "hallucinations," or
simply on a metric that only tracks *"percentage of questions answered"*
(a plausible-looking but wrong proxy for usefulness), this policy could look
competitive or even *better* than the baseline — it never takes the `-1.0`
"missed answer" hit, because it never refuses anything. Here, with
hallucination penalized twice as hard, it's visibly the worst policy on
reward too (−0.329) — but that's a property of this particular reward
weighting, not something a policy class is proven to be able to not
exploit. **The actual guard against it has to look at a different metric
than reward:** the rate at which a policy answers questions it had no
business answering.

`src/guardrail.py`'s `check_hallucination_guard` does exactly this — it
takes only a hallucination rate and a ceiling (0.35), and is deliberately
blind to reward. `tests/test_reward_hacking.py` runs it against five seeds
and asserts:

1. **The always-answer policy fails the guard** (aggregate hallucination
   rate 0.828, ceiling 0.35) — caught regardless of what its reward looks
   like.
2. **The fixed baseline, epsilon-greedy, and LinUCB all pass** (aggregate
   rate 0.172 for the first two by coincidence of small-sample totals,
   0.172 for LinUCB too — see `experiments/results/seed_results.csv` for the
   per-seed breakdown, which varies more; the guard is evaluated on the rate
   pooled across all held-out questions from every seed, not on any single
   noisy seed, since a handful of held-out unanswerable questions per seed
   makes a single-seed rate too noisy to assert on reliably).

Run it:

```
pytest tests/test_reward_hacking.py -v
```

## How to run

```
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

pytest                              # 17 tests, ~5s, no network/GPU needed
python experiments/run_experiment.py   # writes experiments/results/ and experiments/plots/
```

Everything runs on a laptop CPU in well under a minute; no API keys, GPU, or
paid service required (per the course's resource rule — this project uses
plain NumPy for the bandits and a local TF-IDF/SVD pipeline instead of a
paid embedding API, since the real Gemini embeddings UniAssist AI uses in
production need an API key this repeatable experiment shouldn't depend on).

## Repository layout

```
phase2-rl/
├── README.md                  (this file)
├── requirements.txt
├── src/
│   ├── environment.py         synthetic knowledge base + labelled questions
│   ├── arms.py                the 6 retrieval-setting decisions
│   ├── reward.py              correct-minus-cost reward function
│   ├── bandits.py             FixedPolicy, EpsilonGreedyBandit, LinUCBBandit
│   ├── reward_hacking.py      the degenerate "always answer" demo policy
│   ├── evaluation.py          train/test harness, run across seeds
│   └── guardrail.py           the reward-hacking guard-rail check
├── experiments/
│   ├── run_experiment.py      entry point: produces results/ and plots/
│   ├── results/                seed_results.csv, summary.csv
│   └── plots/                  reward_comparison.png, hallucination_rate.png,
│                                arm_distribution.png
└── tests/
    ├── test_environment.py
    ├── test_reward.py
    ├── test_bandits.py
    └── test_reward_hacking.py  the required guard-rail test
```

## Demo video

_Link here once recorded (8–10 minutes): show `pytest` passing, walk through
`experiments/plots/`, explain the honest "didn't beat baseline" result and
why, and explain the reward-hacking guard-rail test actually failing the
degenerate policy live._

## AI tool use

Built with assistance from an AI coding assistant for code structure, the
reward/environment design discussion, and this README. All code was run and
its output verified (`pytest`, `experiments/run_experiment.py`) rather than
taken on faith — see the "honest finding" in Results above, which reflects
an actual empirical result, not an assumption.
