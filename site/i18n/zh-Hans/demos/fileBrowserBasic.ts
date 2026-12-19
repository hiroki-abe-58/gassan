import type ja from '../../ja/demos/fileBrowserBasic';

export default {
  label: '资料文件',
  view: '视图',
  list: '列表',
  grid: '网格',
  names: ['合同', '照片', '报价单_2026年度.pdf', '会议纪要.docx', '店铺外观.jpg', '备忘录.txt'],
  types: ['文件夹', '文件夹', 'PDF', '文档', '图片', '文本'],
  move: '移动',
  rename: '重命名',
  delete: '删除',
  hint: '按下名称即可打开。从行中的“…”选择针对各个项目的操作。',
  opened: '已打开“{0}”。',
  moved: '已收到 {0} 项。',
  renamed: '重命名“{0}”。',
  deleted: '删除“{0}”。',
  comments: {
    items: '项目由使用方持有。文件夹要把 kind 设为 folder（总是排在前面）',
    open: '按下名称时。是文件夹就进入其中，是文件就打开',
    actions: '针对各个项目的操作。会列在“…”菜单里',
    drop: '传入后，只有在拖动文件期间，放置区才会覆盖在上面',
  },
} satisfies typeof ja;
