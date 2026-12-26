import type ja from '../../ja/demos/dateTimeEvent';

export default {
  start: '开始',
  end: '结束',
  endHelp: '不能选择早于开始的时间。选择日期后，会填入与开始相同的时间。',
  comments: {
    value: "值为 'YYYY-MM-DDTHH:mm'（不带时区）。日期和时间都选好时传出",
    min: 'min / max 以日期时间传入。只在选中端点那一天时，才连时间也限制',
  },
} satisfies typeof ja;
