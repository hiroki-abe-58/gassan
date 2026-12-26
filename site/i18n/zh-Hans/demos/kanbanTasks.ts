import type ja from '../../ja/demos/kanbanTasks';

export default {
  label: '开发看板',
  columns: ['未开始', '进行中', '评审', '已完成'],
  titles: ['添加搜索筛选', '账单 PDF 排版错乱', '重写价格页面', '加快登录页面的速度', '收不到通知邮件', '重新梳理权限表'],
  tags: ['功能', '缺陷', '文档', '优化', '缺陷', '功能'],
  owners: ['王芳', '李明轩', '张敏', '刘子涵', '陈静', '杨浩然'],
  hint: '按住卡片的把手，拖到其他列。按下把手，也可以从菜单中移动。',
  moved: '已将“{0}”移到“{1}”。',
} satisfies typeof ja;
