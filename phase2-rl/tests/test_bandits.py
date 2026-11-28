import numpy as np

from src.bandits import EpsilonGreedyBandit, LinUCBBandit


def test_epsilon_greedy_converges_to_the_best_arm_on_a_toy_problem():
    """No context needed here: arm 2 always pays 1.0, everything else pays 0."""
    bandit = EpsilonGreedyBandit(n_arms=4, epsilon=0.1, seed=0)
    rng = np.random.default_rng(0)
    dummy_context = np.zeros(1)
    for _ in range(500):
        arm = bandit.select_arm(dummy_context)
        reward = 1.0 if arm == 2 else 0.0
        bandit.update(dummy_context, arm, reward)

    assert bandit.select_arm(dummy_context) == 2


def test_linucb_learns_a_context_dependent_rule():
    """Arm 0 pays off when the context's first coordinate is positive, arm 1
    when it's negative. A working contextual bandit should pick accordingly;
    a context-free bandit could not do better than chance here."""
    bandit = LinUCBBandit(n_arms=2, context_dim=2, alpha=0.3, seed=0)
    rng = np.random.default_rng(1)

    def reward_for(context, arm):
        wants_arm_0 = context[0] > 0
        return 1.0 if (arm == 0) == wants_arm_0 else 0.0

    for _ in range(300):
        context = rng.normal(size=2)
        context /= np.linalg.norm(context)
        arm = bandit.select_arm(context)
        bandit.update(context, arm, reward_for(context, arm))

    positive_context = np.array([1.0, 0.0])
    negative_context = np.array([-1.0, 0.0])
    assert bandit.select_arm(positive_context) == 0
    assert bandit.select_arm(negative_context) == 1
