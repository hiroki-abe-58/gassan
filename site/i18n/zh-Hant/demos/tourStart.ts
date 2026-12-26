import type ja from '../../ja/demos/tourStart';

export default {
  start: '查看使用方式',
  create: '新增',
  search: '搜尋',
  searchPlaceholder: '尋找專案',
  settings: '設定',
  welcomeTitle: '歡迎',
  welcome: '以 3 個步驟介紹這個畫面的使用方式。隨時可以按 Esc 關閉。',
  createTitle: '建立專案',
  createBody: '可以從這裡建立新的專案。',
  searchTitle: '尋找專案',
  searchBody: '輸入名稱的一部分，就能篩選清單。',
  settingsTitle: '變更設定',
  settingsBody: '通知與成員可以從這裡變更。',
  finished: '已經看到最後。',
  closed: '在中途關閉了。',
  comments: {
    targets: '指向的元素以 ref 或 CSS 選擇器傳入',
    close: '會收到關閉的理由。最後一個步驟的「完成」是 submit，Esc 是 esc，關閉按鈕是 close-button',
    centre: '省略 target 的步驟，會顯示在畫面中央',
  },
} satisfies typeof ja;
