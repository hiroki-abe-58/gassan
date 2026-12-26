import type ja from '../../ja/demos/virtualOrders';

export default {
  label: '订单记录',
  first: '跳到开头',
  middle: '跳到第 5000 条',
  last: '跳到末尾',
  order: '订单 #{0}',
  events: ['已受理', '已确认付款', '已发货', '已送达'],
  range: '共 {0} 条，当前可见第 {1}〜{2} 条',
  comments: {
    size: '高度要事先确定（如果每个项目不同，就传入根据位置返回高度的函数）',
  },
} satisfies typeof ja;
