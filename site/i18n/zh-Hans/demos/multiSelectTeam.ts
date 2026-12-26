import type ja from '../../ja/demos/multiSelectTeam';

export default {
  label: '负责人',
  help: '也可以用拼音或部门查找。休假中的人不能选择。',
  placeholder: '选择成员',
  names: ['王芳', '李明轩', '张敏', '刘子涵', '陈静', '杨浩然（休假中）'],
  readings: ['wang fang', 'li mingxuan', 'zhang min', 'liu zihan', 'chen jing', 'yang haoran'],
  teams: ['设计', '开发', '开发', '销售', '客服', '财务'],
  none: '还没有指定负责人',
  count: '由 {0} 人负责',
  comments: {
    keywords: '在 keywords 中放入拼音或部门后，输入的文字也会匹配它们',
    value: '值是按选择顺序排列的 value 数组。传入 name 时，为每个 value 放一个同名的 hidden input',
  },
} satisfies typeof ja;
