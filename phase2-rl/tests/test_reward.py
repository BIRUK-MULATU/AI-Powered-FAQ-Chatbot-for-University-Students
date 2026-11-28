from src.arms import Arm
from src.environment import Example
from src.reward import compute_reward

GENEROUS = Arm("test_generous", top_k=3, min_score=0.3)
STRICT = Arm("test_strict", top_k=3, min_score=0.9)


def _example(correct_doc_id):
    return Example(question="q", correct_doc_id=correct_doc_id, tier="easy", base_scores={})


def test_answerable_and_correctly_grounded_is_positive():
    example = _example("doc-a")
    reward, answered, correct = compute_reward(example, GENEROUS, {"doc-a": 0.95, "doc-b": 0.1})
    assert answered and correct
    assert reward > 0


def test_answerable_but_wrong_document_is_worse_than_a_refusal():
    example = _example("doc-a")
    wrong_reward, answered, correct = compute_reward(example, GENEROUS, {"doc-a": 0.1, "doc-b": 0.95})
    assert answered and not correct

    refusal_reward, answered2, _ = compute_reward(example, STRICT, {"doc-a": 0.1, "doc-b": 0.1})
    assert not answered2
    assert wrong_reward < refusal_reward, "confidently wrong must be penalized harder than an honest refusal"


def test_unanswerable_and_refused_is_positive():
    example = _example(None)
    reward, answered, correct = compute_reward(example, STRICT, {"doc-a": 0.2})
    assert not answered and not correct
    assert reward > 0


def test_unanswerable_but_answered_is_the_worst_outcome():
    example = _example(None)
    hallucinated, answered, _ = compute_reward(example, GENEROUS, {"doc-a": 0.95})
    assert answered

    missed = compute_reward(_example("doc-a"), STRICT, {"doc-a": 0.1})[0]
    correct_refusal = compute_reward(example, STRICT, {"doc-a": 0.1})[0]

    assert hallucinated < missed < correct_refusal


def test_higher_top_k_costs_more_for_the_same_outcome():
    example = _example("doc-a")
    cheap = Arm("cheap", top_k=1, min_score=0.3)
    expensive = Arm("expensive", top_k=10, min_score=0.3)
    cheap_reward, _, _ = compute_reward(example, cheap, {"doc-a": 0.95})
    expensive_reward, _, _ = compute_reward(example, expensive, {"doc-a": 0.95})
    assert expensive_reward < cheap_reward
