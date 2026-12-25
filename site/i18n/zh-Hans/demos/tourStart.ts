import type ja from '../../ja/demos/tourStart';

export default {
  start: '查看使用方法',
  create: '新建',
  search: '搜索',
  searchPlaceholder: '查找项目',
  settings: '设置',
  welcomeTitle: '欢迎',
  welcome: '用 3 个步骤介绍这个界面的使用方法。随时可以按 Esc 关闭。',
  createTitle: '创建项目',
  createBody: '可以从这里创建新项目。',
  searchTitle: '查找项目',
  searchBody: '输入名称的一部分，就能筛选列表。',
  settingsTitle: '更改设置',
  settingsBody: '通知和成员可以从这里更改。',
  finished: '已看到最后。',
  closed: '已在中途关闭。',
  comments: {
    targets: '指向的元素，用 ref 或 CSS 选择器传入',
    close: '会收到关闭的原因。最后一步的“完成”是 submit，Esc 是 esc，关闭按钮是 close-button',
    centre: '省略了 target 的步骤，会显示在屏幕中央',
  },
} satisfies typeof ja;
