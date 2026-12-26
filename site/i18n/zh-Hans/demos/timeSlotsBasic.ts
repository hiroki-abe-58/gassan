import type ja from '../../ja/demos/timeSlotsBasic';

export default {
  label: '到店时间',
  fewLeft: '仅剩 1 位',
  selected: '已选择 {0}',
  empty: '请选择时间',
  comments: {
    value: "值是 24 小时制的 'HH:mm'。显示方式（24 小时制还是 12 小时制）由语言的习惯或 hourCycle 决定",
    taken: '已约满的时段设为 disabled 并保留。不能选，并带有删除线',
    note: 'note 显示在时间下方，作为说明被读出',
  },
} satisfies typeof ja;
