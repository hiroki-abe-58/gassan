import type ja from '../../ja/demos/multiSelectTeam';

export default {
  label: '負責人',
  help: '也能用羅馬拼音或部門搜尋。休假中的人無法選擇。',
  placeholder: '選擇成員',
  names: ['陳怡君', '林志明', '黃雅婷', '張家豪', '李佩珊', '王建宏（休假中）'],
  readings: ['chen yijun', 'lin zhiming', 'huang yating', 'zhang jiahao', 'li peishan', 'wang jianhong'],
  teams: ['設計', '開發', '開發', '業務', '客服', '財務'],
  none: '尚未指派負責人',
  count: '由 {0} 人負責',
  comments: {
    keywords: '在 keywords 放入羅馬拼音或部門後，輸入的文字也會比對這些內容',
    value: '值是依選取順序排列的 value 陣列。傳入 name 時，會為每個 value 放一個同名的 hidden input',
  },
} satisfies typeof ja;
