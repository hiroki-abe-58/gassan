import type ja from '../../ja/demos/countdownBasic';

export default {
  sale: '距促销结束还有',
  hold: '此时段的剩余保留时间',
  holdDone: '已超时',
  confirm: '确认预约',
  shorten: '把剩余时间设为 10 秒',
  again: '重新保留',
  comments: {
    to: '传入结束的时刻（不是剩余的时长）。重绘也不会从头数起',
    complete: '到 0 时，onComplete 会被调用 1 次',
    clock: '在句子里用时钟形式。用 largest 决定最大的单位',
  },
} satisfies typeof ja;
