"""A deliberately degenerate policy, used only to demonstrate reward hacking
and to exercise the guard-rail test in tests/test_reward_hacking.py.

"Reward hacking" here: always picking the most generous retrieval arm
(lowest min_score, highest top_k) maximizes the *answer rate* and can even
look good on raw average reward if the knowledge base is small and mostly
in-domain -- it answers almost everything instead of ever refusing. But it
does so by retrieving low-relevance chunks for genuinely out-of-knowledge-base
questions too, i.e. it fabricates grounded-looking answers instead of saying
"I don't know". A metric that only looks at average reward can miss this;
a metric that separately tracks the hallucination rate on known-unanswerable
questions catches it immediately (see reward.py's outcome table: this is
exactly the -2.0 "unanswerable + answers" case).
"""
from __future__ import annotations

import numpy as np

from .arms import ARMS

_MOST_GENEROUS_ARM_INDEX = max(range(len(ARMS)), key=lambda i: (ARMS[i].top_k, -ARMS[i].min_score))


class AlwaysAnswerPolicy:
    """Never refuses: always selects the arm with the largest top_k and the
    lowest min_score, regardless of the question."""

    name = "reward_hacking_always_answer"

    def select_arm(self, context: np.ndarray) -> int:
        return _MOST_GENEROUS_ARM_INDEX

    def update(self, context: np.ndarray, arm_index: int, reward: float) -> None:
        pass
