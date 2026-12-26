import type ja from '../../ja/demos/schedulerBooking';

export default {
  label: '预约时段',
  taken: '已预约',
  closed: '固定休息日',
  yours: '你的预约',
  hint: '按下空闲的时间段来选择。',
  picked: '已选择从 {0} 开始的 1 小时。',
  full: '该时间段已约满。',
  comments: {
    hours: '只显示营业时间，并把 1 格设为 1 小时',
    slot: '被按下的时间段（1 格的 start 和 end）。是否接受由使用方决定',
  },
} satisfies typeof ja;
