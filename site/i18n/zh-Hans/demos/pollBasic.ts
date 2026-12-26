import type ja from '../../ja/demos/pollBasic';

export default {
  title: '社区问卷',
  question: '下次学习会，你希望讲哪个主题？',
  options: ['无障碍', '性能测量', '怎样写测试'],
  remaining: '还剩 2 天',
  closedTitle: '已结束的投票',
  closedQuestion: '哪个时段工作效率最高？（可多选）',
  closedOptions: ['早上', '白天', '傍晚', '晚上'],
  comments: {
    options: '票数由使用方保存。结果按传入的顺序排列',
    vote: '发送成功后切换为结果。增加票数由使用方来做（这里是当场加上 1 票）',
    closed: '可多选的投票，把投票的人数（voters）传入，作为占比的分母',
  },
} satisfies typeof ja;
