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
  categoryId?: number | null;
  /** 关联的分类信息，记录详情接口返回 */
  category?: {
    id: number;
    name: string;
  } | null;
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
  categoryId?: number | null;
}

/** 年度统计查询参数 */
export interface GetRecordStatQuery {
  /** 统计年份，四位数字，如 2026 */
  year: string;
}

/** 月度金额统计项：month 为月份（1-12），total 为该月 amount 总和（不含已报销记录） */
export interface RecordMonthlyStat {
  month: number;
  total: number;
}
