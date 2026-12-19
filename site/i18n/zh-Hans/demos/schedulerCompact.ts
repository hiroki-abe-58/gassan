import type ja from '../../ja/demos/schedulerCompact';

export default {
  label: '发布日程',
  titles: ['新功能公告', '价格调整', '客户案例文章', '邮件简报', '年终问候'],
  hint: '按下数量，就会打开当天的日程。',
  opened: '已打开“{0}”。',
  comments: {
    views: '把可显示的视图限定为月和列表',
  },
} satisfies typeof ja;
