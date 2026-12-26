import type ja from '../../ja/demos/countdownBasic';

export default {
  sale: '距離特賣結束',
  hold: '這個時段的剩餘保留時間',
  holdDone: '時間已到',
  confirm: '確認預約',
  shorten: '把剩餘時間設為 10 秒',
  again: '重新保留',
  comments: {
    to: '傳入結束的時刻（不是剩餘的長度）。即使重新繪製，也不會重新倒數',
    complete: '變成 0 時，onComplete 會被呼叫 1 次',
    clock: '在句子之中，使用時鐘的形式。以 largest 決定最大的單位',
  },
} satisfies typeof ja;
