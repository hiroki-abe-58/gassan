import type ja from '../../ja/demos/radioCardsBasic';

export default {
  shipping: '配送方式',
  standard: { label: '一般配送', description: '3〜5 天送達', price: '¥500' },
  express: { label: '快速配送', description: '明天上午送達', price: '¥900' },
  pickup: { label: '門市取貨', description: '這個地區無法取貨', price: '免費' },
  color: '顏色',
  colors: { white: '白色', navy: '海軍藍', beige: '米色' },
  size: '尺寸',
  comments: {
    card: 'radio 的名稱只有 label。description 與 end 會作為說明朗讀',
    disabled: '不能選的選項使用 disabled',
    chip: 'chip 把簡短的字詞橫向排列。色塊只是裝飾，顏色的名稱寫在 label 中',
    soldOut: '沒有庫存的尺寸不能選，並會加上刪除線',
  },
} satisfies typeof ja;
