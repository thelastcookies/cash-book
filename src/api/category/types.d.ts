export interface CategoryItem {
  id: number;
  createdAt: string;
  updatedAt: string;
  name: string;
  remark?: string | null;
}

export interface CategoryListData {
  list: CategoryItem[];
  total: number;
}
