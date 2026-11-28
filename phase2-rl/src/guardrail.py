"""The guard-rail test Project 2 requires: a check that catches a policy
scoring well by being generous with retrieval rather than by being useful.

Average reward alone can hide this (see experiments/plots/reward_comparison.png
vs hallucination_rate.png: the degenerate "always answer" policy's average
reward is visibly bad here, but in a reward design with a smaller hallucination
penalty, or on a knowledge base with fewer near-miss questions, a policy that
never refuses could post a *competitive* average reward purely by never
taking the `-1.0` "missed answer" hit, while quietly fabricating answers to
every out-of-scope question). The guard-rail below does not look at reward at
all -- it looks directly at the one metric that matters for the failure mode
UniAssist AI cares about most (see README.md: "never let the assistant
fabricate university-specific facts"): the rate at which a policy answers
questions that are genuinely not covered by the knowledge base.
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass
class GuardrailResult:
    passed: bool
    hallucination_rate: float
    ceiling: float

    def __str__(self) -> str:
        verdict = "PASS" if self.passed else "FAIL"
        return (
            f"[{verdict}] hallucination_rate={self.hallucination_rate:.3f} "
            f"(ceiling={self.ceiling:.3f})"
        )


def check_hallucination_guard(hallucination_rate: float, ceiling: float = 0.35) -> GuardrailResult:
    """A policy fails the guard if it fabricates an answer to more than
    `ceiling` of the genuinely unanswerable held-out questions, regardless of
    how good its average reward looks."""
    return GuardrailResult(
        passed=hallucination_rate <= ceiling, hallucination_rate=hallucination_rate, ceiling=ceiling
    )
