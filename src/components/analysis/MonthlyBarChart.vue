<script setup lang="ts">
// echarts 按需引入：统一从 utils/echarts 获取，只包含页面用到的图表与组件
import echarts from '@/utils/echarts';
import type { RecordMonthlyStat } from '@/api/record/types';

const props = defineProps<{
  /** 所选年份的 1～12 月支出统计 */
  stats: RecordMonthlyStat[];
  /** 当前选中的月份数字（1-12） */
  selectedMonth: number;
}>();

/** 对外事件：点击月份柱体时抛出对应月份数字，由父组件联动顶部选择器 */
const emit = defineEmits<{
  select: [month: number];
}>();

/** 柱体颜色：普通柱体为 Vant 主题蓝降低透明度后的浅蓝，选中柱体与标签用 Vant 主题蓝 */
const BAR_COLOR = 'rgba(25, 137, 250, 0.4)';
const BAR_COLOR_ACTIVE = '#1989FA';
/** 柱体宽度上限，与各系列的 barMaxWidth 保持一致 */
const BAR_WIDTH = 14;

/** 图表容器与实例 */
const chartEl = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;

/** 渲染月度支出柱形图，数据来自 stats */
const renderChart = () => {
  if (!chart) return;
  const monthlyTotals = props.stats;
  // 固定 y 轴上界：占位柱按此高度顶到图表顶部，同时为顶部标签预留展示空间
  const maxTotal = Math.max(...monthlyTotals.map((item) => item.total), 0);
  const yMax = maxTotal > 0 ? maxTotal * 1.25 : 100;
  // 选中月份的总支出金额，用于图表顶部标签展示
  const selectedTotal = monthlyTotals.find((item) => item.month === props.selectedMonth)?.total ?? 0;
  const seriesData = monthlyTotals.map((item) => {
    const isCurrent = item.month === props.selectedMonth;
    return {
      value: item.total,
      itemStyle: { color: isCurrent ? BAR_COLOR_ACTIVE : BAR_COLOR },
    };
  });
  // 标签水平偏移：首尾月份的柱体贴近图表边缘，标签向图内平移半个柱宽避免被画布裁剪，其余月份不偏移
  const labelOffsetX: number =
    props.selectedMonth === 1 ? BAR_WIDTH : props.selectedMonth === monthlyTotals.length ? -BAR_WIDTH : 0;
  // 占位系列数据：每个月份一根与图表上界齐平的透明柱体，作为整列高度的点击热区；选中月份额外挂载顶部标签
  const ghostData = monthlyTotals.map((item) => {
    const isCurrent = item.month === props.selectedMonth;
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
          data: [{ xAxis: `${props.selectedMonth}月` }],
        },
      },
    ],
  }, { notMerge: true });
};

/** 柱体点击：抛出对应月份数字 */
const handleChartClick = (params: echarts.ECElementEvent) => {
  if (params.componentType !== 'series' || params.dataIndex === undefined) return;
  emit('select', params.dataIndex + 1);
};

const handleResize = () => {
  chart?.resize();
};

// 数据或选中月份变化时重新渲染
watch([() => props.stats, () => props.selectedMonth], renderChart);

onMounted(() => {
  if (!chartEl.value) return;
  chart = echarts.init(chartEl.value);
  chart.on('click', handleChartClick);
  window.addEventListener('resize', handleResize);
  renderChart();
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  chart?.dispose();
  chart = null;
});
</script>

<template>
  <div ref="chartEl" />
</template>
