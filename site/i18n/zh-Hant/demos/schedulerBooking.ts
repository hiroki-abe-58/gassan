import type ja from '../../ja/demos/schedulerBooking';

export default {
  label: '預約時段',
  taken: '已預約',
  closed: '公休日',
  yours: '你的預約',
  hint: '按下空著的時段來選擇。',
  picked: '已選擇從 {0} 開始的 1 小時。',
  full: '該時段已額滿。',
  comments: {
    hours: '只顯示營業時間，並把 1 格設為 1 小時',
    slot: '被按下的時段（1 格的 start 與 end）。是否接受由使用端決定',
  },
} satisfies typeof ja;
