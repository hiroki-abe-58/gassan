import type ja from '../../ja/demos/fileBrowserBasic';

export default {
  label: '文件檔案',
  view: '檢視',
  list: '清單',
  grid: '格狀',
  names: ['合約', '照片', '報價單_2026年度.pdf', '會議記錄.docx', '店面外觀.jpg', '備忘錄.txt'],
  types: ['資料夾', '資料夾', 'PDF', '文件', '圖片', '純文字'],
  move: '移動',
  rename: '重新命名',
  delete: '刪除',
  hint: '按下名稱即可開啟。從列上的「…」選擇各項目的操作。',
  opened: '已開啟「{0}」。',
  moved: '已收到 {0} 個項目。',
  renamed: '重新命名「{0}」。',
  deleted: '刪除「{0}」。',
  comments: {
    items: '項目由使用端保存。資料夾要把 kind 設為 folder（一律排在前面）',
    open: '按下名稱時。資料夾就進入其中，檔案就開啟',
    actions: '各項目的操作。會列在「…」選單裡',
    drop: '傳入後，只有在拖曳檔案期間才會疊上放置區',
  },
} satisfies typeof ja;
