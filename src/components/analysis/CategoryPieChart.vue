<script setup lang="ts">
// echarts 按需引入：统一从 utils/echarts 获取，只包含页面用到的图表与组件
import echarts from '@/utils/echarts';
// 仅类型引入：labelLayout 回调参数类型，全量包中导出，不产生运行时代码
import type { LabelLayoutOptionCallbackParams } from 'echarts';
import type { CategoryStatItem } from './types';

const props = defineProps<{
  /** 当月分类统计（未分类记录不参与统计），按总额降序排列 */
  stats: CategoryStatItem[];
  /** 当前展开的分类 ID，undefined 表示全部收起；对应扇区呈现高亮状态 */
  activeCategoryId?: number;
}>();

/** 对外事件：点击扇区时抛出对应分类 ID；「其他分类」为合并项不触发 */
const emit = defineEmits<{
  select: [categoryId: number];
}>();

/** 生成饼图扇区颜色：按数据顺序从主题蓝出发阶梯变浅 */
const createPieColors = (count: number): string[] => {
  const from = [25, 137, 250];
  const to = [210, 228, 250];
  return Array.from({ length: count }, (_, i) => {
    const ratio = count <= 1 ? 0 : i / (count - 1);
    const [r, g, b] = from.map((v, j) => Math.round(v + (to[j] - v) * ratio));
    return `rgb(${r}, ${g}, ${b})`;
  });
};

/** 饼图展示数据：占比不足 5% 的分类合并为「其他分类」，避免小扇区过多影响展示 */
const pieStats = computed(() => {
  const allTotal = props.stats.reduce((sum, item) => sum + item.total, 0);
  // 达到占比阈值的分类保持独立扇区
  const major = props.stats.filter((item) => (allTotal > 0 ? item.total / allTotal : 0) >= 0.05);
  // 剩余小额分类合计为一个「其他分类」扇区，排在末尾
  const minorTotal = Math.round((allTotal - major.reduce((sum, item) => sum + item.total, 0)) * 100) / 100;
  const data = major.map((item) => ({ name: item.name, value: item.total }));
  if (minorTotal > 0) {
    data.push({ name: '其他分类', value: minorTotal });
  }
  return data;
});

/** 图表容器与实例 */
const chartEl = ref<HTMLDivElement>();
let chart: echarts.ECharts | null = null;

/** 渲染分类占比环形图：扇区颜色按占比阶梯变浅，标签对齐到图表左右边缘 */
const renderChart = () => {
  if (!chart) return;
  chart.setOption({
    // 调色板按数据顺序取色，数据已按总额降序排列
    color: createPieColors(pieStats.value.length),
    series: [
      {
        type: 'pie',
        // 内外半径构成空心圆环
        radius: ['42%', '66%'],
        // 扇区圆角与白色描边贴合卡片风格
        itemStyle: { borderRadius: 6, borderColor: '#FFF', borderWidth: 2 },
        label: {
          formatter: '{b}\n{ratio|{d}%}',
          // 标签对齐到图表边缘，edgeDistance 为距边缘的最小间距
          alignTo: 'edge',
          minMargin: 5,
          edgeDistance: 10,
          // @ts-ignore
          minMargin: 5,
          lineHeight: 15,
          rich: {
            ratio: {
              fontSize: 10,
              color: '#666'
            }
          }
        },
        labelLine: {
          length: 15,
          length2: 0,
          maxSurfaceAngle: 80,
        },
        labelLayout: function (params: LabelLayoutOptionCallbackParams) {
          const isLeft = params.labelRect.x < (chart?.getWidth() ?? 0) / 2;
          const points = params.labelLinePoints as Array<Array<number>>;
          points[2][0] = isLeft
            ? params.labelRect.x
            : params.labelRect.x + params.labelRect.width;
          return {
            labelLinePoints: points
          };
        },
        data: pieStats.value.map((item) => ({ name: item.name, value: item.value })),
      },
    ],
  }, { notMerge: true });
};

/** 扇区点击：按名称找到对应分类并抛出其 ID；「其他分类」是多个小额分类的合并项，无对应分类，不响应 */
const handleChartClick = (params: echarts.ECElementEvent) => {
  if (params.componentType !== 'series') return;
  const target = props.stats.find((item) => item.name === params.name);
  if (target) {
    emit('select', target.categoryId);
  }
};

const handleResize = () => {
  chart?.resize();
};

// 展开分类变化时联动扇区高亮：先取消已有高亮，再对目标扇区触发 emphasis 状态
watch(() => props.activeCategoryId, (categoryId) => {
  if (!chart) return;
  chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
  if (categoryId === undefined) return;
  const targetName = props.stats.find((item) => item.categoryId === categoryId)?.name;
  const dataIndex = pieStats.value.findIndex((item) => item.name === targetName);
  if (dataIndex >= 0) {
    chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex });
  }
});

// 分类统计变化时重新渲染
watch(() => props.stats, renderChart);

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
