import type ja from '../../ja/demos/splitWorkspace';

export default {
  sidebar: '文件夹',
  details: '详情',
  hide: '折叠文件夹',
  show: '展开文件夹',
  collapsed: '文件夹：已折叠',
  width: '文件夹：{0}px',
  folders: ['收件箱', '草稿', '已发送', '账单', '合同', '会议纪要', '设计', '归档'],
  body: '拖动中间的线，文件夹的宽度就会改变。把焦点移到线上，也可以用方向键移动。按 Enter 折叠。',
  detailsBody: '下方的窗格用上下的分隔条调整高度。',
  comments: {
    height: '窗格会撑满容器的高度。高度加在容器上',
    nested: '要分成 3 个以上时，在窗格里再放一个 SplitPane',
  },
} satisfies typeof ja;
