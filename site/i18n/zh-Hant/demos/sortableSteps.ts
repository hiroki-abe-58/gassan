import type ja from '../../ja/demos/sortableSteps';

export default {
  label: '發布流程',
  titles: ['撰寫稿件', '加入圖片', '校對', '決定發布日期', '發布'],
  notes: ['草擬標題與內文', '貼上圖表與螢幕截圖', '確認用語與數字', '通知相關人員', '發布後觀察迴響'],
  hint: '拖曳左側的把手，或按下把手從選單移動。',
  moved: '已將「{0}」移到第 {1} 位。',
  comments: {
    items: '順序由使用端保存。以 onReorder 接收移動後的順序',
  },
} satisfies typeof ja;
