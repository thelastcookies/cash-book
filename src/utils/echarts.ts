/**
 * echarts 按需引入：只注册项目中实际用到的能力，减小打包体积。
 * 当前使用：柱状图、直角坐标系（xAxis/yAxis/grid）、markLine 引导线、Canvas 渲染器。
 */
import * as echarts from 'echarts/core';
import { BarChart } from 'echarts/charts';
import { GridComponent, MarkLineComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([BarChart, GridComponent, MarkLineComponent, CanvasRenderer]);

export default echarts;
