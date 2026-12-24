import type ja from '../../ja/demos/layerPanelBasic';

export default {
  label: '图层',
  flatAlt: '叠加图层后的图片',
  names: {
    waves: '波浪花纹',
    swirl: '旋涡花纹',
    base: '背景',
  },
  comments: {
    layers: '第一项最靠前。也可以是加上了自己的值（这里是要叠加的图片 source）的类型',
    flatten: '把可见的图层从后往前依次叠加，合成 1 张图片',
    change: '接收更改后的数组（从第 2 个参数可以知道更改了什么）',
  },
} satisfies typeof ja;
