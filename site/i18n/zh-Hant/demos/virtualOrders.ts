import type ja from '../../ja/demos/virtualOrders';

export default {
  label: '訂單紀錄',
  first: '移到開頭',
  middle: '移到第 5000 筆',
  last: '移到結尾',
  order: '訂單 #{0}',
  events: ['已受理', '已確認付款', '已出貨', '已送達'],
  range: '共 {0} 筆，目前看得見第 {1}〜{2} 筆',
  comments: {
    size: '高度要事先決定（每個項目不同時，傳入依位置回傳高度的函式）',
  },
} satisfies typeof ja;
