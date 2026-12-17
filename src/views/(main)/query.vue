<script setup lang="ts">
import type { GetRecordQuery, RecordRecord } from '@/api/record/types';

const router = useRouter();

/** 查询表单数据 */
interface QueryForm {
  /** 关键词，对 record 字段做模糊匹配 */
  keyword: string;
  /** 时间区间 [开始, 结束]，null 表示不限时间 */
  range: [Date, Date] | null;
}

/** 日历可选范围：2024-04-01 至今天结束 */
const minDate = dayjs('2024-04-01').toDate();
const maxDate = dayjs().endOf('day').toDate();

const formData = reactive<QueryForm>({
  keyword: '',
  range: null,
});

const showCalendar = ref(false);

/** 快捷选择项：点击后返回对应的时间区间 */
const quickRanges: { label: string; getRange: () => [Date, Date] }[] = [
  { label: '近一周', getRange: () => [dayjs().subtract(6, 'day').startOf('day').toDate(), dayjs().endOf('day').toDate()] },
  { label: '近一月', getRange: () => [dayjs().subtract(29, 'day').startOf('day').toDate(), dayjs().endOf('day').toDate()] },
  { label: '近三月', getRange: () => [dayjs().subtract(2, 'month').startOf('day').toDate(), dayjs().endOf('day').toDate()] },
  { label: '本月', getRange: () => [dayjs().startOf('month').toDate(), dayjs().endOf('day').toDate()] },
  { label: '上月', getRange: () => [dayjs().subtract(1, 'month').startOf('month').toDate(), dayjs().subtract(1, 'month').endOf('month').toDate()] },
];

/** 时间区间的展示文本 */
const rangeText = computed(() =>
  formData.range ? formData.range.map((d) => dayjs(d).format('YYYY-MM-DD')).join(' ~ ') : '',
);

/** 日历确认回调：区间选择固定返回 [开始, 结束] */
const onCalendarConfirm = (dates: Date[]) => {
  if (dates.length === 2) {
    formData.range = [dates[0], dates[1]];
  }
  showCalendar.value = false;
};

/** 快捷选择：直接应用对应时间区间 */
const onQuickSelect = (range: [Date, Date]) => {
  formData.range = range;
  showCalendar.value = false;
};

const queried = ref(false);
const records = ref<RecordRecord[]>([]);

/** 查询记录：不传分页参数，返回全部命中结果 */
const onQuery = async () => {
  const params: GetRecordQuery = {};
  if (formData.keyword) {
    params.keyword = formData.keyword;
  }
  if (formData.range) {
    params.startTime = dayjs(formData.range[0]).format('YYYY-MM-DD');
    params.endTime = dayjs(formData.range[1]).format('YYYY-MM-DD');
  }

  const { success, data, msg } = await getRecords(params);
  if (!success) {
    showToast(msg || '查询失败');
    return;
  }
  records.value = data.list;
  queried.value = true;
};

/** 重置查询条件与结果 */
const onReset = () => {
  formData.keyword = '';
  formData.range = null;
  // records.value = [];
  queried.value = false;
};

/** 按日期分组，展示形式与首页一致 */
const groupedRecords = computed(() => {
  const grouped = groupBy(records.value, (r: RecordRecord) => dayjs(r.createdAt).format('YYYY-MM-DD'));
  return Object.entries(grouped).map(([date, items]) => ({
    date,
    label: dayjs(date).format('YYYY年M月D日 ddd'),
    items,
  }));
});

/** 点击记录跳转详情页 */
const handleRouteToDetail = (record: RecordRecord) => {
  router.push(`/detail/${record.id}`);
};

const handleToggleReimbursed = async (record: RecordRecord) => {
  const res = await updateRecord(record.id, { isReimbursed: !record.isReimbursed });
  if (res.success) {
    record.isReimbursed = !record.isReimbursed;
    showToast(record.isReimbursed ? '已标记报销' : '已取消报销');
  } else {
    showToast(res.msg || '更新失败');
  }
};

/** 删除记录后按当前查询条件重新查询 */
const handleDelete = async (id: number) => {
  const res = await deleteRecord(id);
  if (res.success) {
    showToast('删除成功');
    await onQuery();
  } else {
    showToast(res.msg || '删除失败');
  }
};
</script>

<template>
  <div class="min-h-screen bg-#f7f8fa flex flex-col">
    <div class="bg-white border-b border-#ebedf0 py-3">
      <van-form @submit="onQuery">
        <van-cell-group inset>
          <van-field
            v-model="formData.keyword"
            label="关键字"
            placeholder="请输入关键字"
            clearable
          />
          <van-field
            :model-value="rangeText"
            is-link
            readonly
            label="时间区间"
            placeholder="不限（点击选择）"
            @click="showCalendar = true"
          />
        </van-cell-group>
        <div class="mt-3 mx-4 flex gap-3">
          <van-button type="primary" block native-type="submit">
            查询
          </van-button>
          <van-button block native-type="button" @click="onReset">
            重置
          </van-button>
        </div>
      </van-form>
    </div>
    <div class="flex-1 pb-12">
      <van-empty v-if="!queried" description="输入条件后点击查询" />
      <van-empty v-else-if="records.length === 0" description="暂无记录" />
      <template v-else>
        <van-cell-group
          inset
          v-for="group in groupedRecords"
          :key="group.date"
          :title="group.label"
        >
          <van-swipe-cell v-for="record in group.items" :key="record.id">
            <van-cell
              :title="record.record || '未命名'"
              :value="`¥${(record.amount ?? 0).toFixed(2)}`"
              :label="dayjs(record.createdAt).format('HH:mm')"
              :title-class="record.isReimbursed ? 'line-through decoration-#909090' : ''"
              :value-class="record.isReimbursed ? 'line-through decoration-#606060 text-#606060!' : 'text-#606060!'"
              @click="handleRouteToDetail(record)"
            />
            <template #left>
              <van-button
                square
                :type="record.isReimbursed ? 'warning' : 'primary'"
                :text="record.isReimbursed ? '取消报销' : '标记报销'"
                class="h-full!"
                @click="handleToggleReimbursed(record)"
              />
            </template>
            <template #right>
              <van-button square type="danger" text="删除" class="h-full!" @click="handleDelete(record.id)" />
            </template>
          </van-swipe-cell>
        </van-cell-group>
      </template>
    </div>
    <van-back-top right="20" bottom="20" />
    <van-popup v-model:show="showCalendar" position="bottom" round :style="{ height: '85%' }">
      <div class="flex flex-col h-full">
        <div class="shrink-0 flex gap-2 px-4 py-3">
          <van-tag
            v-for="q in quickRanges"
            :key="q.label"
            type="primary"
            size="large"
            plain
            class="cursor-pointer"
            @click="onQuickSelect(q.getRange())"
          >
            {{ q.label }}
          </van-tag>
        </div>
        <div class="flex-1 min-h-0">
          <van-calendar
            type="range"
            :poppable="false"
            :show-confirm="false"
            allow-same-day
            :min-date="minDate"
            :max-date="maxDate"
            :style="{ height: '100%' }"
            @confirm="onCalendarConfirm"
          />
        </div>
      </div>
    </van-popup>
  </div>
</template>

<style scoped>

</style>
