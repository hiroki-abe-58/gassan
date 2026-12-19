import type ja from '../../ja/demos/imageViewerThumbs';

export default {
  label: '曼德博集合的圖片',
  alts: ['集合的全貌', '海馬谷', '分枝的末端（直式圖片）', '象谷'],
  captions: ['整體的形狀。左側伸出一根細針', '海馬谷。漩渦排成一列', '分枝的末端。直式圖片會配合高度完整顯示', '象谷。像象鼻的形狀排成一列'],
  open: ['以大圖顯示「集合的全貌」', '以大圖顯示「海馬谷」', '以大圖顯示「分枝的末端」', '以大圖顯示「象谷」'],
  comments: {
    start: '先記住按下的縮圖位置再開啟',
    index: 'index 是要顯示的圖片。使用者切換時，會透過 onIndexChange 通知',
  },
} satisfies typeof ja;
