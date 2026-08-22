from __future__ import annotations

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import invalidate_prefix, reference_data_cache
from app.core.exceptions import ConflictError, NotFoundError
from app.db.models.complaint import ComplaintCategory, ComplaintIssueType
from app.repositories.category_repo import CategoryRepository, IssueTypeRepository
from app.schemas.complaint import CategoryCreateRequest, CategoryResponse, IssueTypeResponse

_CACHE_KEY = "categories:list"


def _to_response(category: ComplaintCategory) -> CategoryResponse:
    return CategoryResponse(category_id=category.category_id, category_name=category.category_name)


def _issue_type_to_response(issue: ComplaintIssueType) -> IssueTypeResponse:
    return IssueTypeResponse(
        issue_type_id=issue.issue_type_id,
        category_id=issue.category_id,
        issue_name=issue.issue_name,
        description=issue.description,
        is_active=issue.is_active,
        display_order=issue.display_order,
    )


class CategoryService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.categories = CategoryRepository(db)
        self.issue_types = IssueTypeRepository(db)

    async def list(self) -> list[CategoryResponse]:
        if _CACHE_KEY in reference_data_cache:
            return reference_data_cache[_CACHE_KEY]
        categories = await self.categories.list()
        result = [_to_response(c) for c in categories]
        reference_data_cache[_CACHE_KEY] = result
        return result

    async def list_issue_types(self, category_id: int | None = None) -> list[IssueTypeResponse]:
        cache_key = f"issue_types:{category_id}" if category_id else "issue_types:all"
        if cache_key in reference_data_cache:
            return reference_data_cache[cache_key]

        if category_id:
            category = await self.categories.get_by_id(category_id)
            if not category:
                raise NotFoundError("Category not found.")
            items = await self.issue_types.list_by_category(category_id)
        else:
            items = await self.issue_types.list_all()

        result = [_issue_type_to_response(i) for i in items]
        reference_data_cache[cache_key] = result
        return result

    async def create(self, body: CategoryCreateRequest) -> CategoryResponse:
        if await self.categories.get_by_name(body.category_name) is not None:
            raise ConflictError("Category already exists.")
        category = ComplaintCategory(category_name=body.category_name)
        self.categories.add(category)
        await self.db.commit()
        invalidate_prefix(reference_data_cache, "categories")
        return _to_response(category)
