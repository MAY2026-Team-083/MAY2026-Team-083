from dataclasses import dataclass

from fastapi import Query

from app.core.schemas import PaginationMeta

MAX_PAGE_SIZE = 100
DEFAULT_PAGE_SIZE = 20


@dataclass
class PageParams:
    page: int
    page_size: int

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        return self.page_size


def page_params(
    page: int = Query(1),
    page_size: int | None = Query(None, alias="pageSize"),
    raw_page_size: int | None = Query(None, alias="page_size"),
    limit: int | None = Query(None),
) -> PageParams:
    sz = page_size or raw_page_size or limit or DEFAULT_PAGE_SIZE
    sz = max(1, min(sz, MAX_PAGE_SIZE))
    safe_page = max(1, page)
    return PageParams(page=safe_page, page_size=sz)



def build_meta(*, params: PageParams, total_items: int) -> PaginationMeta:
    total_pages = (total_items + params.page_size - 1) // params.page_size if total_items else 0
    return PaginationMeta(
        page=params.page,
        page_size=params.page_size,
        total_items=total_items,
        total_pages=total_pages,
    )
