import type ja from '../../ja/demos/commentThreadBasic';

export default {
  label: '留言',
  author: '作者',
  names: { mori: '森陽斗', sato: '佐藤葵', hayashi: '林澪', you: '你' },
  texts: {
    question: '加上刪除線，是為了不只依賴顏色嗎？',
    answer: '是的。只把顏色調淡的話，有些人會難以分辨。',
    kept: '對已刪除留言的回覆，會原樣保留。',
    more1: '朗讀時會讀成「無法選擇」，這點也很好。',
    more2: '從時段上方的一行文字就能知道空位的數量，也很有幫助。',
  },
  comments: {
    replyCount: '回覆的總數。比 replies 多時，會顯示載入其餘回覆的按鈕',
    deleted: '已刪除的留言會替換文字，只保留回覆',
    reply: '按下回覆按鈕，會在該留言下方開啟輸入欄位。送出成功後，更改值再重新傳入',
    load: '載入其餘的回覆，加進 replies',
  },
} satisfies typeof ja;
