import type ja from '../../ja/demos/dateTimeEvent';

export default {
  start: '開始',
  end: '結束',
  endHelp: '無法選擇早於開始的時間。選了日期，就會填入與開始相同的時間。',
  comments: {
    value: "值是 'YYYY-MM-DDTHH:mm'（不帶時區）。日期與時間都齊全時才傳出",
    min: 'min / max 以日期時間傳入。只在選到邊界那一天時，才連時間一起限制',
  },
} satisfies typeof ja;
