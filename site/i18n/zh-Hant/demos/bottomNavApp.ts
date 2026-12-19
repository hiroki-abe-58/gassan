import type ja from '../../ja/demos/bottomNavApp';

export default {
  label: '主要',
  home: '首頁',
  search: '搜尋',
  inbox: '通知',
  account: '帳戶',
  unread: '3 則未讀',
  homeBody: '用底部導覽在主要畫面之間切換。',
  searchBody: '圖示下方一律顯示名稱。',
  inboxBody: '開啟後，數字徽章就會消失。',
  accountBody: '項目控制在 3〜5 個。',
  comments: {
    badge: '數字徽章只是裝飾。朗讀時另外附上 badgeLabel（0 不顯示）',
    place: '要固定在畫面底端時，加上 fixed',
  },
} satisfies typeof ja;
