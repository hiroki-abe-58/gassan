import type ja from '../../ja/demos/schedulerTeam';

export default {
  label: '团队日程',
  titles: ['晨会', '设计评审', '午餐会', '去大阪出差', '版本发布', '回顾会', '招聘面试'],
  hint: '按住日程拖到另一天，或按下日程修改日期和时间。',
  changed: '已修改“{0}”的日期和时间。',
  locked: '“{0}”是不能移动的日程。',
  editTitle: '修改日期和时间',
  day: '日期',
  lastDay: '结束日期',
  from: '开始',
  to: '结束',
  cancel: '取消',
  save: '保存',
  comments: {
    events: '日程由使用方持有。只写日期就是全天，加上 T 和时间就是带时间的日程',
    change: '拖动或 Alt + 方向键移动后的结果。接收后更新 events',
    select: '按下后打开的窗口里也要放日期和时间的输入栏（不用拖动也能修改的途径）',
  },
} satisfies typeof ja;
