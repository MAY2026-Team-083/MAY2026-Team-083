"""OUT-OF-CORE-FLOW per the ERD/API docs (see
misc/gaps/assumption_tobe_takecared.md): AI category suggestion and AI
resolution scoring have no supporting user story or endpoint anywhere in the
12-file API catalogue. The DB columns exist, though (`ai_recommended_category`,
`ai_category_confidence`, `resolution_verification.ai_match_score/ai_verdict`),
so — per the "stable interface, placeholder behind it" gap convention — these
are wired at their one natural call site (complaint creation / completion
proof) through a real interface with a no-op implementation, rather than left
entirely unintegrated. Swapping in a real model later means implementing
these two classes, not touching complaint_service.py or verification_service.py.
"""

from abc import ABC, abstractmethod
from decimal import Decimal

from app.db.enums import AiVerdict


class CategorySuggester(ABC):
    @abstractmethod
    async def suggest(self, *, title: str | None, description: str | None) -> tuple[int | None, Decimal | None]:
        """Returns (category_id, confidence_0_to_100) or (None, None)."""


class NoOpCategorySuggester(CategorySuggester):
    async def suggest(self, *, title: str | None, description: str | None) -> tuple[int | None, Decimal | None]:
        return None, None


class ResolutionScorer(ABC):
    @abstractmethod
    async def score(
        self, *, before_url: str | None, after_url: str | None, description: str | None
    ) -> tuple[Decimal | None, AiVerdict | None]:
        """Returns (match_score_0_to_100, verdict) or (None, None)."""


class NoOpResolutionScorer(ResolutionScorer):
    async def score(
        self, *, before_url: str | None, after_url: str | None, description: str | None
    ) -> tuple[Decimal | None, AiVerdict | None]:
        return None, None
