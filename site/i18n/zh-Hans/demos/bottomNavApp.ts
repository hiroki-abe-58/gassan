import type ja from '../../ja/demos/bottomNavApp';

export default {
  label: '主导航',
  home: '首页',
  search: '搜索',
  inbox: '通知',
  account: '账号',
  unread: '3 条未读',
  homeBody: '用底部导航在主要界面之间切换。',
  searchBody: '图标下方始终显示名称。',
  inboxBody: '打开后，数字徽标就会消失。',
  accountBody: '项目控制在 3〜5 个。',
  comments: {
    badge: '数字徽标只是装饰。读屏内容用 badgeLabel 补充（0 不显示）',
    place: '要固定在屏幕底端，就加上 fixed',
  },
} satisfies typeof ja;
