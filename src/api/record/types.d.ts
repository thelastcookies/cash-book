import type { BasePaginationRequest } from '@/api/types';

export interface GetRecordQuery extends BasePaginationRequest {
  /** 关键词，对 record 字段做模糊匹配 */
  keyword?: string;
  amount?: number;
  /** 开始时间（含），按 createdAt 过滤；支持年月日（2026-12-01）或年月日时分（2026-12-01 09:30） */
  startTime?: string;
  /** 结束时间（含），按 createdAt 过滤；支持年月日（2026-12-01）或年月日时分（2026-12-01 09:30） */
  endTime?: string;
}

export interface RecordRecord {
  id: number;
  createdAt: string;
  updatedAt: string;
  record?: string;
  amount?: number;
  isReimbursed?: boolean;
}

export interface RecordRequestRecord {
  createdAt: Date;
  record?: string;
  amount?: number;
}

/** 更新记录请求：id 通过 URL 路径传递，body 中仅需携带待更新的字段 */
export interface RecordUpdateRequestRecord {
  createdAt?: Date;
  record?: string;
  amount?: number;
  isReimbursed?: boolean;
}
