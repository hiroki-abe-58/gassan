import type ja from '../../ja/demos/thumbnailGridBasic';

export default {
  label: '曼德博集合的圖片',
  alts: ['集合的全貌', '海馬谷', '分枝的末端', '象谷'],
  captions: ['倍率 1', '倍率 120', '倍率 2,400', '倍率 60'],
  remove: '刪除',
  removeNames: ['刪除「集合的全貌」', '刪除「海馬谷」', '刪除「分枝的末端」', '刪除「象谷」'],
  restore: '復原已刪除的圖片',
  comments: {
    open: '會通知按下的圖片的編號。讓檢視器從該圖片開始顯示',
    actions: '各張圖片的操作。即使看得到的文字相同，名稱中也要寫出是哪一張圖片',
  },
} satisfies typeof ja;
