import type ja from '../../ja/demos/imageViewerThumbs';

export default {
  label: '曼德博集合的图片',
  alts: ['集合的全貌', '海马谷', '分叉的末端（竖长的图片）', '象谷'],
  captions: ['整体的形状。左侧伸出一根细针', '海马谷。排列着一串螺旋', '分叉的末端。竖长的图片会按高度适配显示', '象谷。排列着象鼻般的形状'],
  open: ['查看“集合的全貌”的大图', '查看“海马谷”的大图', '查看“分叉的末端”的大图', '查看“象谷”的大图'],
  comments: {
    start: '先记下按下的缩略图的位置，再打开',
    index: 'index 是要显示的图片。用户切换图片时，通过 onIndexChange 通知',
  },
} satisfies typeof ja;
