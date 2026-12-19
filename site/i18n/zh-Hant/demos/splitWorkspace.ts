import type ja from '../../ja/demos/splitWorkspace';

export default {
  sidebar: '資料夾',
  details: '詳細資料',
  hide: '收合資料夾',
  show: '展開資料夾',
  collapsed: '資料夾：已收合',
  width: '資料夾：{0}px',
  folders: ['收件匣', '草稿', '寄件備份', '帳單', '合約', '會議紀錄', '設計', '封存'],
  body: '拖曳中間的分隔線，就能改變資料夾的寬度。也可以把焦點移到分隔線上，以方向鍵移動。按 Enter 收合。',
  detailsBody: '下方的窗格以上下之間的分隔線改變高度。',
  comments: {
    height: '窗格會填滿容器的高度。高度加在容器上',
    nested: '要分成 3 個以上時，在窗格中再放入 SplitPane',
  },
} satisfies typeof ja;
