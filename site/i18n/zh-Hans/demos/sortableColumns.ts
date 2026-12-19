import type ja from '../../ja/demos/sortableColumns';

export default {
  label: '表格列的顺序',
  columns: ['名称', '状态', '负责人', '期限', '金额'],
  order: '当前顺序：{0}',
  comments: {
    scroll: '横向列表不换行。放不下时用 ScrollArea 滚动',
  },
} satisfies typeof ja;
