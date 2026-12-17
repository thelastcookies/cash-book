<script setup lang="ts">
import type { CategoryItem } from '@/api/category/types';

const props = defineProps<{
  show: boolean;
  categoryId: number | null;
}>();

const emit = defineEmits<{
  'update:show': [value: boolean];
  confirm: [category: CategoryItem];
}>();

const categories = ref<CategoryItem[]>([]);
const selectedCategoryId = ref<number | null>(null);

// 面板打开时回显当前分类，并懒加载分类列表（仅首次请求）
watch(() => props.show, async (show) => {
  if (!show) return;
  selectedCategoryId.value = props.categoryId;
  if (!categories.value.length) {
    const { success, data, msg } = await getCategories();
    if (!success) {
      showToast(msg || '获取分类失败');
      return;
    }
    categories.value = data.list;
  }
});

const onUpdateShow = (value: boolean) => {
  emit('update:show', value);
};

const onConfirm = () => {
  if (selectedCategoryId.value === null) {
    showToast('请选择分类');
    return;
  }
  const selected = categories.value.find((c) => c.id === selectedCategoryId.value);
  if (!selected) return;
  emit('confirm', selected);
};
</script>

<template>
  <van-popup :show="show" position="bottom" round @update:show="onUpdateShow">
    <div class="flex items-center justify-between px-4 py-3">
      <span class="text-16px font-600">选择分类</span>
      <span class="cursor-pointer text-#1989fa" @click="onConfirm">确定</span>
    </div>
    <div class="max-h-60vh overflow-y-auto pb-4">
      <div
        v-for="cat in categories"
        :key="cat.id"
        class="flex cursor-pointer items-center justify-between px-4 py-3 active:bg-#f2f3f5"
        @click="selectedCategoryId = cat.id"
      >
        <span class="min-w-0">
          <div>{{ cat.name }}</div>
          <div v-if="cat.remark" class="mt-1 text-12px text-#969799">{{ cat.remark }}</div>
        </span>
        <BaseIcon
          v-if="selectedCategoryId === cat.id"
          icon="i-mdi-check"
          size="1.5"
          class="text-#1989fa"
        />
      </div>
      <van-empty v-if="!categories.length" description="暂无分类" />
    </div>
  </van-popup>
</template>

<style scoped>

</style>
