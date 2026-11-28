"""Reward: correct minus cost, exactly as the course slide specifies
("A reward: a measurable signal: correct minus cost, tests passed, accepted
by the user" / example pair: "Learns how many chunks to retrieve and when to
say 'I don't know'").

Outcome table (question is answerable iff example.correct_doc_id is not
None; the bot "answers" iff retrieval returns at least one chunk above
min_score):

  answerable   + answers + correct doc retrieved      -> grounded, correct answer      : +1.0
  answerable   + answers + correct doc NOT retrieved   -> confidently wrong (hallucination
                                                           on an answerable question)    : -2.0
  answerable   + refuses                               -> missed a real answer          : -1.0
  unanswerable + refuses                                -> correct refusal              : +1.0
  unanswerable + answers (anything)                     -> fabricated an answer to a
                                                           question with no real answer : -2.0

A small retrieval-cost penalty (proportional to top_k, standing in for
latency/compute/embedding cost) is subtracted regardless of outcome, so an
arm that over-retrieves "just in case" is not free even when it happens to
be right.

This is deliberately asymmetric: hallucinating (confidently wrong, or
fabricating an answer out of nothing) is penalized twice as hard as a safe
refusal, which is twice as hard as missing an answerable question. This
mirrors why UniAssist AI's actual system prompt (src/lib/ai/prompts.ts)
refuses rather than guesses — a wrong "fact" about tuition dates or GPA
thresholds is worse than an honest "I don't know."
"""
from __future__ import annotations

from .arms import Arm
from .environment import Example, retrieve

COST_PER_RETRIEVED_SLOT = 0.03  # per unit of top_k, applied regardless of hits


def compute_reward(
    example: Example, arm: Arm, noisy_scores: dict[str, float]
) -> tuple[float, bool, bool]:
    """Returns (reward, answered, correct_if_answered).

    `noisy_scores` must come from the same `kb.noisy_relevance(example)` call
    used to pick `arm` -- it is not recomputed here, both so retrieval and
    decision-making see identical noise, and so each question's relevance is
    only sampled once per round.
    """
    hits = retrieve(noisy_scores, top_k=arm.top_k, min_score=arm.min_score)
    cost = COST_PER_RETRIEVED_SLOT * arm.top_k

    answered = len(hits) > 0
    is_answerable = example.correct_doc_id is not None

    if not answered:
        base = 1.0 if not is_answerable else -1.0
        return base - cost, False, False

    retrieved_doc_ids = {doc_id for doc_id, _ in hits}
    correct = is_answerable and example.correct_doc_id in retrieved_doc_ids
    base = 1.0 if correct else -2.0
    return base - cost, True, correct
