import type ja from '../../ja/demos/imageAdjustBasic';

export default {
  alt: '调整颜色的图。旋涡状的花纹',
  label: '颜色调整',
  render: '调整并导出',
  resultAlt: '调整颜色后的图',
  comments: {
    preview: '不用重新生成像素，就能当场显示',
    value: '每一项都是 0 表示“不改变”',
    render: '传入相同的值，就会按看到的样子导出',
  },
} satisfies typeof ja;
