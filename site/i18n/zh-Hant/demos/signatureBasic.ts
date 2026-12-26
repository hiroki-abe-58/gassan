import type ja from '../../ja/demos/signatureBasic';

export default {
  label: '簽收的簽名',
  save: '儲存簽名',
  saved: '儲存的圖片（SVG）：',
  savedAlt: '儲存的簽名',
  comments: {
    label: '把「是什麼的簽名」當作名稱（會被朗讀）',
    save: '值是筆畫的陣列。儲存時轉成 SVG 的字串（伺服器上也能使用同一個函式）',
  },
} satisfies typeof ja;
