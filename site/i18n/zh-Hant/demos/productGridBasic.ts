import type ja from '../../ja/demos/productGridBasic';

export default {
  label: '新上架的商品',
  brand: 'Atlas Wear',
  names: { tee: '棉質 T 恤', tote: '帆布托特包', cap: '斜紋棒球帽', mug: '陶瓷馬克杯' },
  badgeNew: '新品',
  badgeSale: '特價',
  taxIncluded: '含稅',
  addToCart: '加入購物車',
  added: '已加入購物車',
  comments: {
    grid: 'ProductGrid 是有名稱的清單。每張卡片各成為一個項目',
    link: '連結只在名稱上。可點按的範圍擴大到整張卡片',
    actions: 'actions 的操作位在連結的可點按範圍之上，可以按下',
  },
} satisfies typeof ja;
