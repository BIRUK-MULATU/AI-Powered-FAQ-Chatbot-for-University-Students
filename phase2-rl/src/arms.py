"""The decision space: discrete retrieval configurations ("arms").

Each arm is a (top_k, min_score) pair, exactly the two knobs UniAssist AI
already exposes at runtime via ChatbotConfiguration.retrievalTopK /
retrievalMinScore (Admin -> Settings, see README.md in the repo root). The
RL problem Project 2 asks for is: given an incoming question, which of these
configurations should the bot use *for this question*, instead of one fixed
setting for every question?
"""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Arm:
    name: str
    top_k: int
    min_score: float


# Arm 0 is the actual production default (see prisma/schema.prisma:
# ChatbotConfiguration.retrievalTopK=5, retrievalMinScore=0.6) and is used as
# the fixed baseline every learner is compared against.
ARMS: list[Arm] = [
    Arm("production_default", top_k=5, min_score=0.60),
    Arm("strict_cheap", top_k=3, min_score=0.75),
    Arm("balanced", top_k=5, min_score=0.65),
    Arm("generous", top_k=8, min_score=0.45),
    Arm("very_generous", top_k=10, min_score=0.25),
    Arm("ultra_strict", top_k=1, min_score=0.85),
]

BASELINE_ARM_INDEX = 0
