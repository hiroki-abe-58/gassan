import type ja from '../../ja/demos/reactionButtonsBasic';

export default {
  like: '讚',
  repost: '轉發',
  bookmark: '收藏',
  comments: {
    count: '數字會接在名稱之後讀出（「讚 1240」）。按下的狀態以 aria-pressed 傳達',
    noCount: '不傳入 count，就不顯示數字',
  },
} satisfies typeof ja;
