import type ja from '../../ja/demos/pollBasic';

export default {
  title: '社群問卷',
  question: '下次讀書會，你希望談哪個主題？',
  options: ['無障礙', '效能量測', '測試的寫法'],
  remaining: '還剩 2 天',
  closedTitle: '已結束的投票',
  closedQuestion: '你在哪個時段工作最有效率？（可複選）',
  closedOptions: ['早上', '中午', '傍晚', '晚上'],
  comments: {
    options: '票數由使用端持有。結果會依傳入的順序排列',
    vote: '送出成功後會換成結果。票數由使用端來加（這裡是當場加上 1 票）',
    closed: '可複選的投票，要傳入投票的人數（voters）作為百分比的分母',
  },
} satisfies typeof ja;
