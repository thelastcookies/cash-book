<script setup lang="ts">
import type { RecordRecord } from '@/api/record/types';
import type { CategoryItem } from '@/api/category/types';

// 声明组件名，供 App.vue 中 keep-alive 的 exclude 匹配
defineOptions({ name: 'detail' });

const route = useRoute<'/detail/[id]'>();
const router = useRouter();

const record = ref<RecordRecord | null>(null);

const recordId = computed<number | null>(() => {
  const id = Number(route.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
});

const formatAmount = (amount?: number) => `¥${(amount ?? 0).toFixed(2)}`;

const fetchRecord = async () => {
  if (recordId.value === null) {
    showToast('缺少记录 id');
    return;
  }
  const { success, data, msg } = await getRecordById(recordId.value);
  if (!success) {
    showToast(msg || '获取记录失败');
    return;
  }
  record.value = data;
};

onMounted(() => {
  fetchRecord();
});

const onClickLeft = () => {
  router.back();
};

const showRecordEditor = ref(false);
const showAmountEditor = ref(false);
const showCategoryPicker = ref(false);

const onConfirmAmount = async (amount: number) => {
  if (!record.value) return;
  if (amount === record.value.amount) {
    showAmountEditor.value = false;
    return;
  }
  const res = await updateRecord(record.value.id, { amount });
  if (res.success) {
    record.value = { ...record.value, amount };
    showAmountEditor.value = false;
    showToast('金额已更新');
  } else {
    showToast(res.msg || '更新金额失败');
  }
};

const onConfirmRecord = async (text: string) => {
  if (!record.value) return;
  if (text === record.value.record) {
    showRecordEditor.value = false;
    return;
  }
  const res = await updateRecord(record.value.id, { record: text });
  if (res.success) {
    record.value = { ...record.value, record: text };
    showRecordEditor.value = false;
    showToast('条目已更新');
  } else {
    showToast(res.msg || '更新条目失败');
  }
};

const onConfirmCategory = async (category: CategoryItem) => {
  if (!record.value) return;
  const res = await updateRecord(record.value.id, { categoryId: category.id });
  if (res.success) {
    record.value = {
      ...record.value,
      categoryId: category.id,
      category: { id: category.id, name: category.name },
    };
    showCategoryPicker.value = false;
    showToast('分类已更新');
  } else {
    showToast(res.msg || '更新分类失败');
  }
};
</script>

<template>
  <div class="min-h-screen bg-#f7f8fa">
    <van-nav-bar title="记录详情" @click-left="onClickLeft">
      <template #left>
        <BaseIcon icon="i-mdi-chevron-left" size="1.5" />
      </template>
    </van-nav-bar>
    <template v-if="record">
      <van-cell-group inset class="mt-4">
        <!-- 上：名称与金额 -->
        <van-cell>
          <template #title>
            <div class="text-center">
              <div class="py-2 text-16px">{{ record.record || '未命名' }}</div>
              <div class="py-3 text-28px font-600">{{ formatAmount(record.amount) }}</div>
            </div>
          </template>
        </van-cell>
        <!-- 下：更多信息 -->
        <van-cell>
          <template #title>
            <div class="flex flex-col gap-3 py-1">
              <div class="flex cursor-pointer items-center justify-between" @click="showRecordEditor = true">
                <span class="text-#969799">条目</span>
                <span class="flex items-center">
                  <span>{{ record.record }}</span>
                  <BaseIcon icon="i-mdi-chevron-right" size="1" class="text-#969799 ms-0!" />
                </span>
              </div>
              <div class="flex cursor-pointer items-center justify-between" @click="showAmountEditor = true">
                <span class="text-#969799">金额</span>
                <span class="flex items-center">
                  <span>{{ formatAmount(record.amount) }}</span>
                  <BaseIcon icon="i-mdi-chevron-right" size="1" class="text-#969799 ms-0!" />
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-#969799">记录时间</span>
                <span>{{ dayjs(record.createdAt).format('YYYY-MM-DD HH:mm') }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-#969799">是否已报销</span>
                <span>{{ record.isReimbursed ? '是' : '否' }}</span>
              </div>
              <div class="flex cursor-pointer items-center justify-between" @click="showCategoryPicker = true">
                <span class="text-#969799">分类</span>
                <span class="flex items-center">
                  <span>{{ record.category?.name || '未分类' }}</span>
                  <BaseIcon icon="i-mdi-chevron-right" size="1" class="text-#969799 ms-0!" />
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-#969799">ID</span>
                <span>{{ record.id }}</span>
              </div>
            </div>
          </template>
        </van-cell>
      </van-cell-group>
    </template>
    <!-- 金额编辑面板 -->
    <AmountEditorComp
      v-model:show="showAmountEditor"
      :content="record?.amount"
      @confirm="onConfirmAmount"
    />
    <!-- 条目编辑面板 -->
    <RecordEditorComp
      v-model:show="showRecordEditor"
      :content="record?.record"
      @confirm="onConfirmRecord"
    />
    <!-- 分类选择面板 -->
    <CategoryPickerComp
      v-model:show="showCategoryPicker"
      :category-id="record?.categoryId ?? null"
      @confirm="onConfirmCategory"
    />
  </div>
</template>

<style scoped>

</style>
