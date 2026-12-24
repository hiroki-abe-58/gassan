import type ja from '../../ja/demos/imageHistogramBasic';

export default {
  alt: '查看亮度分布的图。波浪状的花纹',
  channels: '显示的分布',
  luma: '明度',
  rgb: '红、绿、蓝',
  histogram: '直方图',
  adjust: '亮度和对比度',
  comments: {
    read: '统计的是应用编辑之后的图片',
    data: '统计完成之前是 null（显示空的盒子）',
    controls: '限定要显示的滑块',
  },
} satisfies typeof ja;
