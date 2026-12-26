import type ja from '../../ja/demos/timeSlotsBasic';

export default {
  label: '到店時間',
  fewLeft: '剩 1 個名額',
  selected: '已選擇 {0}',
  empty: '請選擇時間',
  comments: {
    value: "值是 24 小時制的 'HH:mm'。顯示方式（24 小時制或 12 小時制）由語言的慣例或 hourCycle 決定",
    taken: '已額滿的時段設為 disabled 並保留下來。無法選擇，並會加上刪除線',
    note: 'note 會顯示在時間下方，並作為說明朗讀',
  },
} satisfies typeof ja;
