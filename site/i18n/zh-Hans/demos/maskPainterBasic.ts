import type ja from '../../ja/demos/maskPainterBasic';

export default {
  label: '要重绘的范围',
  alt: '涂抹蒙版的图片。圆和线的花纹',
  render: '导出蒙版',
  resultAlt: '导出的蒙版。涂抹的地方为白色，其余为黑色',
  comments: {
    value: '笔画按相对于图片的比例（0〜1）保存。粗细也是相对于图片宽度的比例',
    render: '按图片的像素数导出（涂抹的地方为白色，其余为黑色）',
  },
} satisfies typeof ja;
