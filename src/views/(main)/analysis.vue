<script setup lang="ts">
// echarts 按需引入：统一从 utils/echarts 获取，只包含页面用到的图表与组件
import echarts from '@/utils/echarts';
import type { PickerOption } from 'vant';
import type { GetRecordQuery, RecordMonthlyStat, RecordRecord } from '@/api/record/types';

const router = useRouter();

const now = dayjs();

/** 最早数据月份：与查询页的最小时间（2024-04-01）保持一致 */
const MIN_MONTH = dayjs('2024-04-01').startOf('month');

/** 可选月份选项：从当前月往前逐月列出，直到最早数据月份 */
const monthOptions: PickerOption[] = (() => {
  const options: PickerOption[] = [];
  let cursor = now.startOf('month');
  while (!cursor.isBefore(MIN_MONTH)) {
    const label = cursor.format('YYYY年M月');
    options.push({ text: label, value: label });
    cursor = cursor.subtract(1, 'month');
  }
  return options;
})();

/** 单列月份选择器的列定义 */
const monthColumns = [monthOptions];

/** 选中的统计月份，默认当前月 */
const selectedMonth = ref(now.format('YYYY年M月'));
/** 传给 Picker 的选中值：单向传入，仅在确认回调中更新，避免滚动过程中就触发数据刷新 */
const selectedValues = computed(() => [selectedMonth.value]);
const showMonthPicker = ref(false);

/** Picker 确认回调：提交选择并关闭弹窗 */
const onPickerConfirm = ({ selectedValues: values }: { selectedValues: Array<string | number> }) => {
  const value = values[0];
  if (value !== undefined) {
    selectedMonth.value = String(value);
  }
  showMonthPicker.value = false;
};

/** 根据所选月份解析统计年份：无论选 1～12 月，均展示该年份的全年数据 */
const statYear = computed(() => selectedMonth.value.slice(0, 4));
/** 所选月份的月份数字（1-12），从「2026年12月」格式中解析 */
const selectedMonthNum = computed(() => Number(selectedMonth.value.match(/年(\d+)月/)?.[1] ?? 0));

const chartEl = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;
/** 所选年份的月度统计，用于计算与上月的支出对比 */
const monthlyStats = ref<RecordMonthlyStat[]>([]);

/** 柱体颜色：普通柱体为 Vant 主题蓝降低透明度后的浅蓝，选中柱体与标签用 Vant 主题蓝 */
const BAR_COLOR = 'rgba(25, 137, 250, 0.4)';
const BAR_COLOR_ACTIVE = '#1989FA';
/** 柱体宽度上限，与各系列的 barMaxWidth 保持一致 */
const BAR_WIDTH = 14;

/** 拉取所选年份的月度统计并渲染柱形图，失败时返回错误信息，成功返回 undefined */
const renderChart = async (): Promise<string | undefined> => {
  if (!chart) return;
  const { success, data, msg } = await getRecordStatistics({ year: statYear.value });
  if (!success) {
    return msg || '获取统计失败';
  }
  const monthlyTotals = data ?? [];
  monthlyStats.value = monthlyTotals;
  // 固定 y 轴上界：占位柱按此高度顶到图表顶部，同时为顶部标签预留展示空间
  const maxTotal = Math.max(...monthlyTotals.map((item) => item.total), 0);
  const yMax = maxTotal > 0 ? maxTotal * 1.25 : 100;
  // 选中月份的总支出金额，用于图表顶部标签展示
  const selectedTotal = monthlyTotals.find((item) => item.month === selectedMonthNum.value)?.total ?? 0;
  const seriesData = monthlyTotals.map((item) => {
    const isCurrent = item.month === selectedMonthNum.value;
    return {
      value: item.total,
      itemStyle: { color: isCurrent ? BAR_COLOR_ACTIVE : BAR_COLOR },
    };
  });
  // 标签水平偏移：首尾月份的柱体贴近图表边缘，标签向图内平移半个柱宽避免被画布裁剪，其余月份不偏移
  const labelOffsetX: number =
    selectedMonthNum.value === 1 ? BAR_WIDTH : selectedMonthNum.value === monthlyTotals.length ? - BAR_WIDTH : 0;
  // 占位系列数据：每个月份一根与图表上界齐平的透明柱体，作为整列高度的点击热区；选中月份额外挂载顶部标签
  const ghostData = monthlyTotals.map((item) => {
    const isCurrent = item.month === selectedMonthNum.value;
    return {
      value: yMax,
      itemStyle: { color: 'transparent' },
      label: isCurrent
        ? {
          show: true,
          position: 'top' as const,
          offset: [labelOffsetX, 0],
          distance: 4,
          formatter: `¥${selectedTotal.toLocaleString('zh-CN')}`,
          backgroundColor: BAR_COLOR_ACTIVE,
          color: '#FFF',
          fontWeight: 'bold',
          padding: [4, 5] as [number, number],
          borderRadius: 4,
        }
        : undefined,
    };
  });
  chart.setOption({
    // 柱状图必须显式声明坐标轴；y 轴仅用于数据映射，不做视觉展示
    yAxis: { show: false, max: yMax },
    xAxis: {
      type: 'category',
      data: monthlyTotals.map((item) => `${item.month}月`),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#969799' },
    },
    grid: { left: 12, right: 12, top: 36, bottom: 28 },
    series: [
      {
        name: '总支出',
        type: 'bar',
        data: seriesData,
        barMaxWidth: BAR_WIDTH,
        // 柱体圆角贴合 Vant 圆角风格
        itemStyle: { borderRadius: 8 },
      },
      {
        // 占位系列：透明柱体与主柱体同槽重叠，整列高度均可响应点击；关闭动画，让标签直接出现
        type: 'bar',
        barGap: '-100%',
        animation: false,
        barMaxWidth: BAR_WIDTH,
        data: ghostData,
        // 引导线：在选中月份位置垂直贯穿绘图区，连接柱顶与图表顶部标签；置于柱体下层，被柱面遮挡的部分不可见
        markLine: {
          silent: true,
          animation: false,
          symbol: 'none',
          label: { show: false },
          lineStyle: { color: BAR_COLOR_ACTIVE, opacity: 0.35, width: 1, type: 'dashed' },
          z: 1,
          data: [{ xAxis: `${selectedMonthNum.value}月` }],
        },
      },
    ],
  }, { notMerge: true });
};

const handleResize = () => chart?.resize();

/** 所选月份的全部记录：不含已报销记录，按 amount 降序排列 */
const monthRecords = ref<RecordRecord[]>([]);
/** 当前展示的记录条数：先展示 8 条，之后每次「查看全部」追加 10 条 */
const visibleCount = ref(8);
/** 当前展示的记录切片 */
const visibleRecords = computed(() => monthRecords.value.slice(0, visibleCount.value));
/** 是否仍有未展示的记录 */
const hasMore = computed(() => visibleCount.value < monthRecords.value.length);

/** 请求所选月份的全部记录并按 amount 降序排列，失败时返回错误信息，成功返回 undefined */
const fetchMonthRecords = async (): Promise<string | undefined> => {
  const monthStart = dayjs().year(Number(statYear.value)).month(selectedMonthNum.value - 1).startOf('month');
  const params: GetRecordQuery = {
    startTime: monthStart.format('YYYY-MM-DD'),
    endTime: monthStart.endOf('month').format('YYYY-MM-DD'),
  };
  const { success, data, msg } = await getRecords(params);
  if (!success) {
    return msg || '获取月份记录失败';
  }
  const list = data?.list ?? [];
  // 过滤掉已报销记录，与统计图表的口径保持一致
  monthRecords.value = [...list]
    .filter((item) => !item.isReimbursed)
    .sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0));
  visibleCount.value = 8;
};

/** 「查看全部」：追加展示 10 条 */
const handleViewMore = () => {
  visibleCount.value += 10;
};

/** 点击记录跳转详情页 */
const handleRouteToDetail = (record: RecordRecord) => {
  router.push(`/detail/${record.id}`);
};

/** 所选月份的支出笔数（不含已报销记录） */
const monthCount = computed(() => monthRecords.value.length);
/** 所选月份的支出总额（不含已报销记录），保留两位小数 */
const monthTotal = computed(() =>
  Math.round(monthRecords.value.reduce((sum, item) => sum + (item.amount ?? 0), 0) * 100) / 100,
);
/** 上一个月的支出总额：来自所选年份的月度统计，所选月份为该年首月时无数据 */
const prevMonthTotal = computed(() =>
  monthlyStats.value.find((item) => item.month === selectedMonthNum.value - 1)?.total,
);
/** 与上月支出的差值：正数为多出，负数为少出；上月无数据时为 undefined */
const monthDiff = computed(() =>
  prevMonthTotal.value === undefined ? undefined : Math.round((monthTotal.value - prevMonthTotal.value) * 100) / 100,
);
/** 前 8 笔支出（amount 降序）占本月总支出的百分比 */
const topSharePercent = computed(() => {
  if (monthTotal.value === 0) return 0;
  const topSum = monthRecords.value.slice(0, 8).reduce((sum, item) => sum + (item.amount ?? 0), 0);
  return Math.round((topSum / monthTotal.value) * 10000) / 100;
});

/** 数据刷新 loading 状态：切换月份请求期间展示遮罩 */
const dataLoading = ref(false);
/** loading 延迟展示时长：请求快速返回时避免遮罩闪烁 */
const LOADING_DELAY_MS = 300;

/** 刷新图表与当月记录列表；withLoading 为 true 时延迟展示 loading 遮罩，错误提示在遮罩关闭后展示 */
const refreshData = async (withLoading: boolean) => {
  // 用局部变量保存定时器，避免并发刷新时旧调用的清理逻辑影响新调用的定时器
  let timer: ReturnType<typeof setTimeout> | undefined;
  if (withLoading) {
    timer = setTimeout(() => { dataLoading.value = true; }, LOADING_DELAY_MS);
  }
  const [chartError, listError] = await Promise.all([renderChart(), fetchMonthRecords()]);
  // 请求结束：取消尚未触发的延迟定时器并关闭遮罩
  clearTimeout(timer);
  dataLoading.value = false;
  const error = [chartError, listError].filter(Boolean).join('；');
  if (error) {
    showToast(error);
  }
};

/** 柱体点击：选中对应月份，与顶部选择器联动 */
const handleChartClick = (params: echarts.ECElementEvent) => {
  if (params.componentType !== 'series' || params.dataIndex === undefined) return;
  selectedMonth.value = `${statYear.value}年${params.dataIndex + 1}月`;
};

// 切换月份时刷新数据，期间展示 loading
watch(selectedMonth, () => refreshData(true));

onMounted(() => {
  if (!chartEl.value) return;
  chart = echarts.init(chartEl.value);
  window.addEventListener('resize', handleResize);
  chart.on('click', handleChartClick);
  refreshData(false);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  chart?.dispose();
  chart = null;
});
</script>

<template>
  <div class="min-h-screen bg-#f7f8fa flex flex-col">
    <!-- 月份选择与月度支出柱形图：放在同一个 van-cell 中 -->
    <van-cell-group inset class="mt-3!">
      <van-cell class="px-2.5!">
        <div class="text-left text-#000/80">
        <span
          class="items-center gap-1 cursor-pointer pl-1"
          @click="showMonthPicker = true"
        >
          {{ selectedMonth }}
          <BaseIcon
            icon="i-mdi-chevron-down"
            size="1"
          />
        </span>
        <!-- 月度支出总结：数字部分用主题色大字号强调 -->
        <div class="mt-2 pl-2 text-14px">
          <div>
            <span>{{ selectedMonthNum }}月，共支出</span>
            <span class="mx-1 d-din-font text-20px leading-20px text-#1989fa font-bold">{{ monthCount }}</span>
            <span>笔，总计</span>
            <span class="mx-1 d-din-font text-20px leading-20px text-#1989fa font-bold">{{ monthTotal.toFixed(2) }}</span>
            <span>元</span>
          </div>
          <div v-if="monthDiff !== undefined" class="mt-1 text-#606060">
            <span>比上月{{ monthDiff >= 0 ? '多出' : '减少' }}</span>
            <span class="mx-1 d-din-font text-20px leading-20px text-#1989fa font-bold">{{ Math.abs(monthDiff).toFixed(2) }}</span>
            <span>元</span>
          </div>
        </div>
          <!-- 月度支出柱形图：固定高度，下方预留后续功能区 -->
          <div ref="chartEl" class="mt-2 w-full h-60" />
        </div>
      </van-cell>
    </van-cell-group>
    <!-- 所选月份支出明细：按 amount 降序，先展示 8 条，可逐步展开 -->
    <van-cell-group inset class="mt-3! pb-12">
      <van-empty v-if="monthRecords.length === 0" description="该月暂无记录" />
      <template v-else>
        <!-- 排行说明 cell：展示支出集中度；after:hidden 移除 vant 画在 ::after 上的底部分割线 -->
        <van-cell class="after:hidden! pb-1!">
          <template #title>
            <div class="text-20px font-bold my-1">支出排行</div>
            <div class="mt-1 text-13px text-#969799">
              前8笔占本月总支出的
              <span class="d-din-font text-16px text-#1989fa">{{ topSharePercent }}%</span>
            </div>
          </template>
        </van-cell>
        <van-cell
          v-for="(record, index) in visibleRecords"
          :key="record.id"
          center
          :title="record.record || '未命名'"
          :value="`¥${(record.amount ?? 0).toFixed(2)}`"
          :label="dayjs(record.createdAt).format('M月D日 HH:mm')"
          value-class="text-#606060!"
          @click="handleRouteToDetail(record)"
        >
          <!-- 编号置于左侧图标插槽，配合 center 属性相对整行垂直居中 -->
          <template #icon>
            <BaseIcon
              v-if="index < 8"
              :icon="`i-mdi-numeric-${index + 1}-circle-outline`"
              size="1.2"
              class="text-#606060 mr-2"
            />
            <span v-else class="w-4.8 text-center text-14px text-#606060 d-din-font mr-2">{{ index + 1 }}</span>
          </template>
        </van-cell>
        <van-cell v-if="hasMore" title="查看更多" title-class="text-center text-#1989fa" @click="handleViewMore" />
      </template>
    </van-cell-group>
    <van-back-top right="20" bottom="20" />
    <!-- 数据刷新 loading 遮罩 -->
    <van-overlay :show="dataLoading" class-name="bg-#000/10!">
      <div class="h-full flex items-center justify-center">
        <van-loading size="24px" color="#1989FA" vertical></van-loading>
      </div>
    </van-overlay>
    <van-popup v-model:show="showMonthPicker" position="bottom" round>
      <van-picker
        :model-value="selectedValues"
        :columns="monthColumns"
        title="选择月份"
        @confirm="onPickerConfirm"
        @cancel="showMonthPicker = false"
      />
    </van-popup>
  </div>
</template>

<style scoped>

</style>
