import type ja from '../../ja/demos/articleFeedbackBasic';

export default {
  contact: '問題沒有解決時，請提出詢問',
  voted: '已收到你的回答',
  commented: '已收到你的意見',
  comments: {
    vote: '答案是 true（有）或 false（沒有）',
    comment: '傳入 onComment 後，回答之後會出現留下意見的欄位',
    children: '只會在按下「沒有」之後顯示',
  },
} satisfies typeof ja;
