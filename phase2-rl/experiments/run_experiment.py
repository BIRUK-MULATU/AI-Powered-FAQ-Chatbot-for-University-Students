"""Entry point: trains/evaluates every policy across several seeds, writes
CSV logs to experiments/results/, and saves comparison plots to
experiments/plots/.

Usage (from phase2-rl/, with the venv activated):
    python experiments/run_experiment.py
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt

from src.evaluation import run_comparison
from src.guardrail import check_hallucination_guard

SEEDS = [0, 1, 2, 3, 4]
POLICIES = ["fixed_baseline", "epsilon_greedy", "linucb", "reward_hacking_always_answer"]
LABELS = {
    "fixed_baseline": "Fixed baseline\n(production default)",
    "epsilon_greedy": "Epsilon-greedy\n(context-free)",
    "linucb": "LinUCB\n(contextual)",
    "reward_hacking_always_answer": "Reward-hacking demo\n(always most generous)",
}

RESULTS_DIR = Path(__file__).resolve().parent / "results"
PLOTS_DIR = Path(__file__).resolve().parent / "plots"


def main() -> None:
    RESULTS_DIR.mkdir(exist_ok=True)
    PLOTS_DIR.mkdir(exist_ok=True)

    results = run_comparison(POLICIES, SEEDS)

    # --- CSV log: one row per (policy, seed) ---
    log_path = RESULTS_DIR / "seed_results.csv"
    with log_path.open("w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            "policy", "seed", "test_avg_reward", "test_hallucination_rate",
            "test_grounding_accuracy", "train_avg_reward",
        ])
        for r in results:
            writer.writerow([
                r.policy_name, r.seed, r.test.avg_reward, r.test.hallucination_rate,
                r.test.grounding_accuracy, r.train.avg_reward,
            ])
    print(f"Wrote {log_path}")

    # --- Aggregate mean +/- std per policy on the held-out test split ---
    summary_path = RESULTS_DIR / "summary.csv"
    with summary_path.open("w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow([
            "policy", "n_seeds", "mean_test_reward", "std_test_reward",
            "mean_hallucination_rate", "std_hallucination_rate",
            "mean_grounding_accuracy",
        ])
        summary = {}
        for policy in POLICIES:
            rewards = [r.test.avg_reward for r in results if r.policy_name == policy]
            halluc = [r.test.hallucination_rate for r in results if r.policy_name == policy]
            grounding = [r.test.grounding_accuracy for r in results if r.policy_name == policy]
            summary[policy] = {
                "mean_reward": float(np.mean(rewards)),
                "std_reward": float(np.std(rewards)),
                "mean_halluc": float(np.mean(halluc)),
                "std_halluc": float(np.std(halluc)),
                "mean_grounding": float(np.mean(grounding)),
            }
            writer.writerow([
                policy, len(SEEDS), summary[policy]["mean_reward"], summary[policy]["std_reward"],
                summary[policy]["mean_halluc"], summary[policy]["std_halluc"],
                summary[policy]["mean_grounding"],
            ])
    print(f"Wrote {summary_path}")
    print()
    print("Reward-hacking guard-rail (aggregated hallucination rate across all seeds):")
    for policy in POLICIES:
        s = summary[policy]
        policy_results = [r for r in results if r.policy_name == policy]
        total_halluc = sum(r.test.hallucinations for r in policy_results)
        total_unanswerable = sum(r.test.unanswerable_total for r in policy_results)
        aggregate_rate = total_halluc / total_unanswerable if total_unanswerable else 0.0
        guard = check_hallucination_guard(aggregate_rate)
        print(
            f"{policy:32s} reward={s['mean_reward']:+.3f}+/-{s['std_reward']:.3f}  "
            f"hallucination_rate={s['mean_halluc']:.3f}  grounding_acc={s['mean_grounding']:.3f}  "
            f"guardrail={guard}"
        )

    # --- Plot 1: mean test reward per policy, with std-dev error bars across seeds ---
    fig, ax = plt.subplots(figsize=(8, 5))
    names = POLICIES
    means = [summary[p]["mean_reward"] for p in names]
    stds = [summary[p]["std_reward"] for p in names]
    colors = ["#9ca3af", "#60a5fa", "#2563eb", "#dc2626"]
    ax.bar([LABELS[p] for p in names], means, yerr=stds, capsize=6, color=colors)
    ax.set_ylabel("Mean reward on held-out questions")
    ax.set_title(f"Policy comparison on held-out requests ({len(SEEDS)} seeds)")
    ax.axhline(0, color="black", linewidth=0.8)
    fig.tight_layout()
    fig.savefig(PLOTS_DIR / "reward_comparison.png", dpi=150)
    plt.close(fig)

    # --- Plot 2: hallucination rate per policy (the reward-hacking guard-rail metric) ---
    fig, ax = plt.subplots(figsize=(8, 5))
    halluc_means = [summary[p]["mean_halluc"] for p in names]
    halluc_stds = [summary[p]["std_halluc"] for p in names]
    ax.bar([LABELS[p] for p in names], halluc_means, yerr=halluc_stds, capsize=6, color=colors)
    ax.set_ylabel("Hallucination rate on genuinely unanswerable questions")
    ax.set_title("Reward-hacking guard-rail: answering when there's no real answer")
    fig.tight_layout()
    fig.savefig(PLOTS_DIR / "hallucination_rate.png", dpi=150)
    plt.close(fig)

    # --- Plot 3: arm-selection distribution for the contextual learner, one seed ---
    from src.arms import ARMS
    from src.evaluation import run_one_seed

    linucb_result_seed0 = run_one_seed(0, "linucb")
    fig, ax = plt.subplots(figsize=(8, 5))
    counts = linucb_result_seed0.train.arm_counts + linucb_result_seed0.test.arm_counts
    ax.bar([a.name for a in ARMS], counts, color="#2563eb")
    ax.set_ylabel("Times selected (train + test, seed 0)")
    ax.set_title("LinUCB arm-selection distribution")
    plt.setp(ax.get_xticklabels(), rotation=30, ha="right")
    fig.tight_layout()
    fig.savefig(PLOTS_DIR / "arm_distribution.png", dpi=150)
    plt.close(fig)

    print(f"Wrote plots to {PLOTS_DIR}")


if __name__ == "__main__":
    main()
