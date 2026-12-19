import type ja from '../../ja/demos/kanbanTasks';

export default {
  label: '開發看板',
  columns: ['未開始', '進行中', '審查中', '已完成'],
  titles: ['新增搜尋篩選', '帳單 PDF 跑版', '重寫價格頁面', '讓登入畫面更快', '收不到通知郵件', '重新檢視權限表'],
  tags: ['功能', '錯誤', '文件', '改善', '錯誤', '功能'],
  owners: ['陳怡君', '林志明', '黃雅婷', '張家豪', '李佩珊', '王建宏'],
  hint: '抓住卡片的把手，拖曳到其他欄。按下把手，也能從選單移動。',
  moved: '已將「{0}」移到「{1}」。',
} satisfies typeof ja;
