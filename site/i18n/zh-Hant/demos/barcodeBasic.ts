import type ja from '../../ja/demos/barcodeBasic';

export default {
  format: '條碼的種類',
  ean13: 'EAN-13',
  ean8: 'EAN-8',
  code128: 'Code 128',
  value: '要轉成條碼的值',
  valueHelp: '每次輸入，圖片都會跟著變。EAN 只能用數字，最後 1 位是檢查碼。',
  label: '商品的條碼',
  invalid: '這個值無法轉成這種條碼（位數或檢查碼不符）。',
  comments: {
    label: '把「是什麼的條碼」當作名稱（會被朗讀）',
    invalid: '值無法轉成條碼時，不會畫出任何東西。先確認，再告知',
  },
} satisfies typeof ja;
