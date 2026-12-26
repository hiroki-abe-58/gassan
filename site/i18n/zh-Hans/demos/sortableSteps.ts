import type ja from '../../ja/demos/sortableSteps';

export default {
  label: '发布前的步骤',
  titles: ['撰写稿件', '插入图片', '校对', '确定发布日期', '发布'],
  notes: ['起草标题和正文', '贴上图表和截图', '核对用语和数字', '通知相关人员', '发布后查看反响'],
  hint: '按住左侧的把手拖动，或按下把手后从菜单中移动。',
  moved: '已将“{0}”移到第 {1} 位。',
  comments: {
    items: '顺序由使用方持有。通过 onReorder 接收移动后的顺序',
  },
} satisfies typeof ja;
