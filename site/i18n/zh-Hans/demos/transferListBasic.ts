import type ja from '../../ja/demos/transferListBasic';

export default {
  label: '成员权限',
  source: '可授予的权限',
  target: '已授予的权限',
  labels: ['查看', '评论', '编辑', '发布', '成员管理', '账单管理', '导出'],
  descriptions: ['可以阅读文章和草稿', '可以在文章下发表评论', '可以修改文章', '可以发布和撤下文章', '可以邀请和移除成员', '始终授予所有者', '可以导出为 CSV'],
  granted: '已授予的权限：',
  comments: {
    items: 'disabled 的项目无法移动，会留在当前所在的一侧',
    summary: '值是所选 value 组成的数组。顺序与 items 一致',
  },
} satisfies typeof ja;
