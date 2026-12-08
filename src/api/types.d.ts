export interface BaseResponseBody<T = unknown> {
  success: boolean;
  code: number;
  msg: string;
  data: T;
}

export interface BasePaginationRequest {
  page?: number;
  pageSize?: number;
}

export interface PaginatedData<T> {
  list: T[];
  total: number;
  /** 启用分页时返回；未传分页参数（批量查询）时为 undefined */
  page?: number;
  pageSize?: number;
}
