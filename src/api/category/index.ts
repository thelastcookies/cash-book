import type { BaseResponseBody } from '@/api/types';
import type { CategoryListData } from '@/api/category/types';

export const getCategories = () => {
  return useGet<BaseResponseBody<CategoryListData>>(
    `${BASE_URL}/api/category`,
  );
};
