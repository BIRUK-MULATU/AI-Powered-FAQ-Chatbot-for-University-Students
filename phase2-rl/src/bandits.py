"""Learners: a fixed baseline, a context-free epsilon-greedy bandit, and a
contextual LinUCB bandit (Li, Chu, Langford & Schapire 2010 -- the course's
assigned key paper for this chapter).

All three share the same interface (`select_arm`, `update`) so the
experiment runner and replay evaluation don't need to know which one they're
driving.
"""
from __future__ import annotations

import numpy as np

from .arms import Arm, ARMS, BASELINE_ARM_INDEX


class FixedPolicy:
    """The current production behavior: always the same arm, regardless of
    the question. This is what UniAssist AI actually does today
    (ChatbotConfiguration is one global row) -- the thing Project 2 must
    beat."""

    name = "fixed_baseline"

    def __init__(self, arm_index: int = BASELINE_ARM_INDEX):
        self.arm_index = arm_index

    def select_arm(self, context: np.ndarray) -> int:
        return self.arm_index

    def update(self, context: np.ndarray, arm_index: int, reward: float) -> None:
        pass  # never learns -- that's the point


class EpsilonGreedyBandit:
    """Context-free multi-armed bandit: tracks a running average reward per
    arm and mostly exploits the best one, occasionally exploring. Doesn't use
    the question at all -- a middle ground between the fixed baseline and
    the contextual LinUCB learner below."""

    name = "epsilon_greedy"

    def __init__(self, n_arms: int = len(ARMS), epsilon: float = 0.1, seed: int = 0):
        self.n_arms = n_arms
        self.epsilon = epsilon
        self.rng = np.random.default_rng(seed)
        self.counts = np.zeros(n_arms)
        self.sums = np.zeros(n_arms)

    def select_arm(self, context: np.ndarray) -> int:
        if self.rng.random() < self.epsilon or np.all(self.counts == 0):
            return int(self.rng.integers(self.n_arms))
        means = np.where(self.counts > 0, self.sums / np.maximum(self.counts, 1), 0.0)
        return int(np.argmax(means))

    def update(self, context: np.ndarray, arm_index: int, reward: float) -> None:
        self.counts[arm_index] += 1
        self.sums[arm_index] += reward


class LinUCBBandit:
    """Contextual bandit from Li et al. (2010), 'A Contextual-Bandit Approach
    to Personalized News Article Recommendation'. Each arm keeps a ridge
    regression over the context (here: the question's embedding) and picks
    the arm with the highest upper confidence bound on expected reward.
    """

    name = "linucb"

    def __init__(self, n_arms: int, context_dim: int, alpha: float = 0.3, seed: int = 0):
        self.n_arms = n_arms
        self.d = context_dim
        self.alpha = alpha
        self.rng = np.random.default_rng(seed)
        self.A = [np.eye(context_dim) for _ in range(n_arms)]
        self.b = [np.zeros(context_dim) for _ in range(n_arms)]

    def select_arm(self, context: np.ndarray) -> int:
        scores = np.empty(self.n_arms)
        for a in range(self.n_arms):
            A_inv = np.linalg.inv(self.A[a])
            theta = A_inv @ self.b[a]
            mean = theta @ context
            bonus = self.alpha * np.sqrt(max(context @ A_inv @ context, 0.0))
            scores[a] = mean + bonus
        best = np.flatnonzero(scores == scores.max())
        return int(self.rng.choice(best))

    def update(self, context: np.ndarray, arm_index: int, reward: float) -> None:
        self.A[arm_index] += np.outer(context, context)
        self.b[arm_index] += reward * context


def make_learner(kind: str, context_dim: int, seed: int):
    if kind == "fixed_baseline":
        return FixedPolicy()
    if kind == "epsilon_greedy":
        return EpsilonGreedyBandit(n_arms=len(ARMS), seed=seed)
    if kind == "linucb":
        return LinUCBBandit(n_arms=len(ARMS), context_dim=context_dim, seed=seed)
    if kind == "reward_hacking_always_answer":
        from .reward_hacking import AlwaysAnswerPolicy

        return AlwaysAnswerPolicy()
    raise ValueError(f"unknown learner kind: {kind}")
