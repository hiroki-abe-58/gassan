import type ja from '../../ja/demos/transferListBasic';

export default {
  label: '成員的權限',
  source: '可授予的權限',
  target: '已授予的權限',
  labels: ['檢視', '留言', '編輯', '發布', '成員管理', '帳單管理', '匯出'],
  descriptions: ['可閱讀文章與草稿', '可在文章下留言', '可修改文章', '可發布與撤下文章', '可邀請與移除成員', '擁有者一定會有', '可匯出為 CSV'],
  granted: '已授予的權限：',
  comments: {
    items: 'disabled 的項目無法移動。會留在原本的一側',
    summary: '值是所選 value 的陣列。順序依 items 的順序',
  },
} satisfies typeof ja;
