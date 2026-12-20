import type ja from '../../ja/demos/productGridBasic';

export default {
  label: '新上架的商品',
  brand: 'Atlas Wear',
  names: { tee: '棉质 T 恤', tote: '帆布托特包', cap: '斜纹棒球帽', mug: '陶瓷马克杯' },
  badgeNew: '新品',
  badgeSale: '特价',
  taxIncluded: '含税',
  addToCart: '加入购物车',
  added: '已加入购物车',
  comments: {
    grid: 'ProductGrid 是带名称的列表。每张卡片各是一个列表项',
    link: '链接只放在名称上。可点击区域铺满整张卡片',
    actions: 'actions 中的操作位于链接的可点击区域之上，可以按下',
  },
} satisfies typeof ja;
