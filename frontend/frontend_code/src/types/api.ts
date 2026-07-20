// Generic API envelope shapes (mirrors 05_List_of_APIs_with_Interface/00-README.md)

export interface ApiResponse<T> {
  data: T;
}

export interface PaginationMeta {
  page:       number;
  pageSize:   number;
  totalItems: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface ApiError {
  error: {
    code:    string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface PaginationParams {
  page?:     number;
  pageSize?: number;
}
