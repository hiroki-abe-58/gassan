import type ja from '../../ja/demos/postBasic';

export default {
  name: '佐藤葵',
  body: '決定讓預約時段即使額滿也不移除，留在原位。\n一移除，正要按下的時段就會在手指底下變成另一個時間。',
  imageAlt: '碎形圖案',
  copy: '複製連結',
  report: '檢舉',
  copied: '已複製連結',
  reported: '已收到檢舉',
  comments: {
    date: '寫成「12 分鐘前」這樣的形式，超過 7 天的改以日期顯示。絕對的日期時間放在 title 中',
    handlers: '只有傳入的操作才會顯示按鈕。值由使用端持有',
    menu: '傳入 menu 後，右上角會顯示選單按鈕',
  },
} satisfies typeof ja;
