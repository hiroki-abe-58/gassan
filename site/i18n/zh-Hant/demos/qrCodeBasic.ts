import type ja from '../../ja/demos/qrCodeBasic';

export default {
  value: '要轉成 QR 碼的字串',
  valueHelp: '每次輸入，圖片都會跟著變。字串越長，模組就越細小。',
  level: '錯誤修正的強度',
  label: '車票的 QR 碼',
  copy: '複製車票的 URL',
  comments: {
    level: '越強越耐髒污與缺損，但模組會變得更細小',
    label: '把「是什麼的 QR 碼」當作名稱（會被朗讀）',
    text: '為了無法掃描的人，也以文字顯示相同的內容',
  },
} satisfies typeof ja;
