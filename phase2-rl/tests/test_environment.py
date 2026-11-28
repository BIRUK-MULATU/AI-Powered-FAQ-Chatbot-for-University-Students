import numpy as np

from src.environment import build_examples, build_knowledge_base, retrieve, train_test_split


def test_build_examples_is_deterministic_given_seed():
    a = build_examples(seed=7)
    b = build_examples(seed=7)
    assert [e.question for e in a] == [e.question for e in b]
    assert [e.correct_doc_id for e in a] == [e.correct_doc_id for e in b]


def test_build_examples_different_seeds_reshuffle():
    a = build_examples(seed=0)
    b = build_examples(seed=1)
    assert [e.question for e in a] != [e.question for e in b]


def test_examples_cover_answerable_and_unanswerable():
    examples = build_examples(seed=0)
    answerable = [e for e in examples if e.correct_doc_id is not None]
    unanswerable = [e for e in examples if e.correct_doc_id is None]
    assert len(answerable) > 0
    assert len(unanswerable) > 0


def test_train_test_split_is_disjoint_and_covers_all_examples():
    examples = build_examples(seed=3)
    train, test = train_test_split(examples, seed=3)
    train_questions = {e.question for e in train}
    test_questions = {e.question for e in test}
    assert train_questions.isdisjoint(test_questions)
    assert len(train) + len(test) == len(examples)


def test_knowledge_base_context_embedding_is_unit_norm_and_reproducible():
    kb = build_knowledge_base(seed=0)
    emb = kb.context_embedding("When does the tuition waiver application open?")
    assert emb.shape == (kb.svd.n_components,)
    assert np.isclose(np.linalg.norm(emb), 1.0, atol=1e-6)

    emb2 = kb.context_embedding("When does the tuition waiver application open?")
    assert np.allclose(emb, emb2)


def test_noisy_relevance_is_reproducible_within_a_seed():
    kb = build_knowledge_base(seed=0)
    examples = build_examples(seed=0)
    example = examples[0]
    first = kb.noisy_relevance(example)
    second = kb.noisy_relevance(example)
    assert first == second


def test_retrieve_respects_top_k_and_min_score():
    scores = {"a": 0.9, "b": 0.8, "c": 0.5, "d": 0.1}
    hits = retrieve(scores, top_k=2, min_score=0.6)
    assert hits == [("a", 0.9), ("b", 0.8)]

    hits_strict = retrieve(scores, top_k=2, min_score=0.95)
    assert hits_strict == []
