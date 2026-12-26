import type ja from '../../ja/demos/priceAndRating';

export default {
  plain: '一般的價格',
  sale: '折扣時',
  monthly: '其他貨幣，以及附在後面的字詞',
  rating: '評分與評分數量',
  small: '小星星（用於清單中的卡片）',
  taxIncluded: '含稅',
  perMonth: '/ 月',
  comments: {
    compare: 'compareAt 是折扣前的金額。只有比 amount 大時才會顯示',
    locale: '千分位與貨幣符號由介面文字的語言與 currency 決定',
    stars: '星星與數字是一張圖片。朗讀為「5 分中的 4.2 分（128 則評分）」',
  },
} satisfies typeof ja;
