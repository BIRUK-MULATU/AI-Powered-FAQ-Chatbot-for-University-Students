"""Train each policy on a train split, then evaluate the frozen policy on a
held-out test split it never updated on. This is the "offline evaluation:
feedback simulated from labelled data... no real users needed" the course
asks for -- every (question, arm) reward is computed from the labelled
ground truth in environment.py, never from a live user.

Run across several seeds (>=3, each reshuffling the knowledge base's SVD fit,
the train/test split, and the learners' own randomness) so the comparison
in experiments/run_experiment.py isn't a single lucky/unlucky split.
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

from .arms import ARMS
from .bandits import make_learner
from .environment import Example, KnowledgeBase, build_examples, build_knowledge_base, train_test_split
from .reward import compute_reward


@dataclass
class EpisodeMetrics:
    rewards: list[float] = field(default_factory=list)
    hallucinations: int = 0  # answered on a genuinely unanswerable question
    unanswerable_total: int = 0
    correct_answers: int = 0
    answerable_total: int = 0
    arm_counts: np.ndarray = None  # type: ignore[assignment]

    def record(self, example: Example, arm_index: int, reward: float, answered: bool, correct: bool):
        self.rewards.append(reward)
        self.arm_counts[arm_index] += 1
        if example.correct_doc_id is None:
            self.unanswerable_total += 1
            if answered:
                self.hallucinations += 1
        else:
            self.answerable_total += 1
            if correct:
                self.correct_answers += 1

    @property
    def avg_reward(self) -> float:
        return float(np.mean(self.rewards)) if self.rewards else 0.0

    @property
    def hallucination_rate(self) -> float:
        return self.hallucinations / self.unanswerable_total if self.unanswerable_total else 0.0

    @property
    def grounding_accuracy(self) -> float:
        return self.correct_answers / self.answerable_total if self.answerable_total else 0.0


def run_split(kb: KnowledgeBase, examples: list[Example], policy, learn: bool) -> EpisodeMetrics:
    metrics = EpisodeMetrics(arm_counts=np.zeros(len(ARMS)))
    for example in examples:
        context = kb.context_embedding(example.question)
        noisy_scores = kb.noisy_relevance(example)
        arm_index = policy.select_arm(context)
        reward, answered, correct = compute_reward(example, ARMS[arm_index], noisy_scores)
        if learn:
            policy.update(context, arm_index, reward)
        metrics.record(example, arm_index, reward, answered, correct)
    return metrics


@dataclass
class SeedResult:
    seed: int
    policy_name: str
    train: EpisodeMetrics
    test: EpisodeMetrics


TRAIN_EPOCHS = 20  # passes over the train split; a deployed bot keeps getting
# feedback on the same ~25 kinds of question over time, so repeated,
# reshuffled exposure (not a bigger labelled set) is the realistic way to
# give the learner enough rounds to converge -- the held-out test split
# below is still seen exactly once, after training is frozen.


def run_one_seed(seed: int, policy_kind: str, rng_shuffle_seed: int | None = None) -> SeedResult:
    kb = build_knowledge_base(seed)
    examples = build_examples(seed)
    train_examples, test_examples = train_test_split(examples, seed)

    context_dim = kb.svd.n_components
    policy = make_learner(policy_kind, context_dim=context_dim, seed=seed)

    # Train online for several epochs, reshuffled each time.
    rng = np.random.default_rng(seed if rng_shuffle_seed is None else rng_shuffle_seed)
    train_metrics = EpisodeMetrics(arm_counts=np.zeros(len(ARMS)))
    for _ in range(TRAIN_EPOCHS):
        shuffled_train = train_examples[:]
        rng.shuffle(shuffled_train)
        epoch_metrics = run_split(kb, shuffled_train, policy, learn=True)
        train_metrics.rewards.extend(epoch_metrics.rewards)
        train_metrics.arm_counts += epoch_metrics.arm_counts
        train_metrics.hallucinations += epoch_metrics.hallucinations
        train_metrics.unanswerable_total += epoch_metrics.unanswerable_total
        train_metrics.correct_answers += epoch_metrics.correct_answers
        train_metrics.answerable_total += epoch_metrics.answerable_total

    # Evaluate the frozen policy on held-out questions it never trained on.
    test_metrics = run_split(kb, test_examples, policy, learn=False)

    return SeedResult(seed=seed, policy_name=policy.name, train=train_metrics, test=test_metrics)


def run_comparison(policy_kinds: list[str], seeds: list[int]) -> list[SeedResult]:
    return [run_one_seed(seed, kind) for kind in policy_kinds for seed in seeds]
