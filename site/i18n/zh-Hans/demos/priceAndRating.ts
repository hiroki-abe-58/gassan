import type ja from '../../ja/demos/priceAndRating';

export default {
  plain: '普通的价格',
  sale: '降价时',
  monthly: '其他货币，以及附在后面的文字',
  rating: '评分与评分数量',
  small: '小号的星星（用于列表中的卡片）',
  taxIncluded: '含税',
  perMonth: '/ 月',
  comments: {
    compare: 'compareAt 是降价前的金额。只在大于 amount 时显示',
    locale: '千位分隔符和货币符号，由文字的语言和 currency 决定',
    stars: '星星和数字是一张图片。读屏读作“5 分中的 4.2 分（128 个评分）”',
  },
} satisfies typeof ja;
