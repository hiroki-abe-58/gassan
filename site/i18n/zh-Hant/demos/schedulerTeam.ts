import type ja from '../../ja/demos/schedulerTeam';

export default {
  label: '團隊行程',
  titles: ['晨會', '設計審查', '午餐會', '到大阪出差', '版本發布', '回顧會議', '徵才面試'],
  hint: '把行程拖曳到另一天，或按下行程變更日期與時間。',
  changed: '已變更「{0}」的日期與時間。',
  locked: '「{0}」是不能移動的行程。',
  editTitle: '變更日期與時間',
  day: '日期',
  lastDay: '結束日期',
  from: '開始',
  to: '結束',
  cancel: '取消',
  save: '儲存',
  comments: {
    events: '行程由使用端保存。只寫日期就是整天，加上 T 與時間就是有時間的行程',
    change: '拖曳或 Alt + 方向鍵移動後的結果。接收後更新 events',
    select: '按下後開啟的視窗裡也要放日期與時間的欄位（不必拖曳也能變更的途徑）',
  },
} satisfies typeof ja;
