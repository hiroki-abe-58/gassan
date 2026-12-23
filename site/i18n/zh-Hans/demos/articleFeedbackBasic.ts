import type ja from '../../ja/demos/articleFeedbackBasic';

export default {
  contact: '没有解决时，提交咨询',
  voted: '已收到回答',
  commented: '已收到意见',
  comments: {
    vote: '回答是 true（有）或 false（没有）',
    comment: '传入 onComment 后，回答之后会出现意见的输入框',
    children: '只在“没有”之后出现',
  },
} satisfies typeof ja;
