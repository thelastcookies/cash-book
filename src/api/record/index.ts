import type { BaseResponseBody, PaginatedData } from '@/api/types'
import type { GetRecordQuery, GetRecordStatQuery, RecordMonthlyStat, RecordRecord, RecordRequestRecord, RecordUpdateRequestRecord } from '@/api/record/types'

export const getRecords = (params: GetRecordQuery) => {
  return useGet<BaseResponseBody<PaginatedData<RecordRecord>>, GetRecordQuery>(
    `${BASE_URL}/api/record`,
    params,
  );
};

export const getRecordById = (id: number) => {
  return useGet<BaseResponseBody<RecordRecord>>(
    `${BASE_URL}/api/record/${id}`,
  );
};

export const saveRecord = (data: RecordRequestRecord) => {
  return usePost<BaseResponseBody<RecordRecord>, RecordRequestRecord>(
    `${BASE_URL}/api/record`,
    data,
  );
};

export const updateRecord = (id: number, data: RecordUpdateRequestRecord) => {
  return usePut<BaseResponseBody<RecordRecord>, RecordUpdateRequestRecord>(
    `${BASE_URL}/api/record/${id}`,
    data,
  );
};

/** 年度统计：按月汇总 amount 总和（不含已报销记录），固定返回 12 个月 */
export const getRecordStatistics = (params: GetRecordStatQuery) => {
  return useGet<BaseResponseBody<RecordMonthlyStat[]>, GetRecordStatQuery>(
    `${BASE_URL}/api/record/statistics`,
    params,
  );
};

export const deleteRecord = (id: number) => {
  return useDelete<BaseResponseBody<RecordRecord>>(
    `${BASE_URL}/api/record/${id}`,
  );
};
