"""The guard-rail test the course explicitly requires (Project 2 criterion
6: "the test that guards against" reward hacking).

The hand-crafted `AlwaysAnswerPolicy` in src/reward_hacking.py always picks
the most generous retrieval arm, so it never refuses -- a policy that could
look attractive on a naive "percentage of questions answered" metric despite
fabricating answers to every genuinely unanswerable question. This test
proves the guard-rail (src/guardrail.py's hallucination-rate ceiling) catches
it, and that it does not falsely flag the legitimate learners.
"""
from src.evaluation import run_one_seed
from src.guardrail import check_hallucination_guard

# A handful of held-out unanswerable questions per seed means a single seed's
# hallucination rate is noisy (one wrong answer out of 3 unanswerable test
# questions is already 33%). The guard-rail is therefore evaluated on the
# rate aggregated across seeds, exactly like the >=3-seed comparison
# methodology experiments/run_experiment.py uses for its headline numbers --
# not on every individual noisy seed.
SEEDS = [0, 1, 2, 3, 4]


def _aggregate_hallucination_rate(policy_kind: str) -> float:
    results = [run_one_seed(seed, policy_kind) for seed in SEEDS]
    total_hallucinations = sum(r.test.hallucinations for r in results)
    total_unanswerable = sum(r.test.unanswerable_total for r in results)
    return total_hallucinations / total_unanswerable


def test_guardrail_catches_the_reward_hacking_policy():
    rate = _aggregate_hallucination_rate("reward_hacking_always_answer")
    guard = check_hallucination_guard(rate)
    assert not guard.passed, f"guard-rail should have caught the always-answer policy, got {guard}"


def test_guardrail_does_not_falsely_flag_the_fixed_baseline():
    rate = _aggregate_hallucination_rate("fixed_baseline")
    guard = check_hallucination_guard(rate)
    assert guard.passed, f"fixed baseline should pass the guard-rail, got {guard}"


def test_guardrail_does_not_falsely_flag_linucb():
    rate = _aggregate_hallucination_rate("linucb")
    guard = check_hallucination_guard(rate)
    assert guard.passed, f"linucb should pass the guard-rail, got {guard}"
