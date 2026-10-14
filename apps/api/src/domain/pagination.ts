/** Page request shared by every list endpoint. Mirrors @core/core's FilterParams. */
export interface PageQuery {
  page: number;
  pageSize: number;
  /** Free text; each resource decides which fields it matches. */
  search?: string | undefined;
}

/** Mirrors @core/core's PaginatedResponse, so CrudService.filter() reads it as is. */
export interface Page<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}
