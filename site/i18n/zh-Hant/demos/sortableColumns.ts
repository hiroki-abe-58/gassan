import type ja from '../../ja/demos/sortableColumns';

export default {
  label: '表格各欄的順序',
  columns: ['名稱', '狀態', '負責人', '期限', '金額'],
  order: '目前的順序：{0}',
  comments: {
    scroll: '橫向清單不換行。放不下時以 ScrollArea 捲動',
  },
} satisfies typeof ja;
