import type ja from '../../ja/demos/seatMapBasic';

export default {
  label: '座位',
  front: '銀幕',
  standard: '一般座位 NT$320',
  premium: '豪華座位 NT$450',
  picked: '已選的座位：',
  none: '請選擇座位（最多 4 個）',
  comments: {
    rows: '每一排的座位，從開頭依序排列。null 是走道',
    zones: '分區（票價等）會顯示在座位的顏色、圖例與朗讀中。max 是可選數量的上限',
    summary: '根據已選的座位（id 的陣列），製作合計金額或下一個畫面',
  },
} satisfies typeof ja;
