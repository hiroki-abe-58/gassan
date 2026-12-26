import type ja from '../../ja/demos/articleCardsBasic';

export default {
  label: '最新文章',
  categories: { design: '設計', forms: '表單' },
  titles: {
    slots: '預約時段，額滿了也留在原位',
    birthDate: '把出生日期欄位分成 3 個的理由',
    close: '細數模態視窗的關閉方式',
    toast: '快顯通知在消失之前，來得及讀完嗎',
  },
  excerpts: {
    slots: '移除已額滿的時段，其他時段的位置就會移動。這裡說明決定以刪除線保留下來的理由。',
    birthDate: '出生日期不讓人用日曆選。直接輸入數字比較快。',
    close: 'Esc、遮罩、關閉按鈕、返回按鈕。要保留哪幾條，取決於視窗的種類。',
    toast: '依字數決定顯示的時間。',
  },
  authors: { sato: '佐藤葵', mori: '森陽斗' },
  comments: {
    horizontal: 'horizontal 的卡片，自身的寬度夠寬時會把圖片放在一旁',
    grid: 'ArticleGrid 是帶名稱的清單。每張卡片各自成為一個項目',
    date: "date 是 Date 或 'YYYY-MM-DD'。以 time 元素寫出",
  },
} satisfies typeof ja;
