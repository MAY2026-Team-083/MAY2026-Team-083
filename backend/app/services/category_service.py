import re
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import invalidate_prefix, reference_data_cache
from app.core.exceptions import ConflictError
from app.db.models.complaint import ComplaintCategory
from app.repositories.category_repo import CategoryRepository
from app.schemas.complaint import CategoryCreateRequest, CategoryResponse

_CACHE_KEY = "categories:list"


def slugify_category(name: str) -> str:
    """Converts category display name to a stable machine-readable identifier (slug).
    e.g. 'Electricity & Streetlighting' -> 'electricity_streetlighting'
         'Roads & Infrastructure' -> 'roads_infrastructure'
    """
    s = name.lower().replace("&", " ").replace("-", " ")
    s = re.sub(r"[^\w\s]", "", s)
    return re.sub(r"\s+", "_", s.strip())


def _to_response(category: ComplaintCategory) -> CategoryResponse:
    slug = slugify_category(category.category_name)
    return CategoryResponse(
        category_id=category.category_id,
        category_name=category.category_name,
        value=slug,
        label=category.category_name,
    )


class CategoryService:
    """Not in the documented API catalogue (see
    misc/gaps/assumption_tobe_takecared.md) — added because `categoryId` is
    used throughout complaints/assignments/SLA policies with nothing to list
    or validate against otherwise."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.categories = CategoryRepository(db)

    async def list(self) -> list[CategoryResponse]:
        if _CACHE_KEY in reference_data_cache:
            return reference_data_cache[_CACHE_KEY]
        categories = await self.categories.list()
        result = [_to_response(c) for c in categories]
        reference_data_cache[_CACHE_KEY] = result
        return result

    async def create(self, body: CategoryCreateRequest) -> CategoryResponse:
        if await self.categories.get_by_name(body.category_name) is not None:
            raise ConflictError("Category already exists.")
        category = ComplaintCategory(category_name=body.category_name)
        self.categories.add(category)
        await self.db.commit()
        invalidate_prefix(reference_data_cache, "categories")
        return _to_response(category)
