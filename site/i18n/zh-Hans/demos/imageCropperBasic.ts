import type ja from '../../ja/demos/imageCropperBasic';

export default {
  aspect: '宽高比',
  free: '自由',
  label: '裁剪照片',
  alt: '裁剪前的图。旋涡状的花纹',
  render: '裁剪并导出',
  resultAlt: '裁剪后的图',
  comments: {
    aspect: '宽 ÷ 高。传入后，会固定框的宽高比',
    value: '值是相对于旋转、翻转之后的图片的比例（0〜1），以及旋转、翻转',
    render: '用 Canvas 2D 裁剪，并返回 Blob。长边最多 640 像素',
  },
} satisfies typeof ja;
