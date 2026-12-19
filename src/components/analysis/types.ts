// 分析页图表共用的业务类型声明
import type { RecordRecord } from '@/api/record/types';

/** 分类统计项：分类名称、当月总额及该分类下的记录 */
export interface CategoryStatItem {
  /** 分类 ID */
  categoryId: number;
  /** 分类名称 */
  name: string;
  /** 该分类当月支出总额，保留两位小数 */
  total: number;
  /** 该分类下的当月记录 */
  records: RecordRecord[];
}
