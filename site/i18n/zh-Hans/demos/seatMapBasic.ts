import type ja from '../../ja/demos/seatMapBasic';

export default {
  label: '座位',
  front: '银幕',
  standard: '普通座 45 元',
  premium: 'VIP 座 65 元',
  picked: '已选座位：',
  none: '请选择座位（最多 4 个）',
  comments: {
    rows: '按排传入，每排的座位从起始一侧依次排列。null 是过道',
    zones: '分区（票价等）会体现在座位的颜色、图例和播报里。max 是可选数量的上限',
    summary: '根据选中的座位（id 的数组），算出合计金额或做出下一个页面',
  },
} satisfies typeof ja;
