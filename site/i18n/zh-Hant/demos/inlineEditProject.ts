import type ja from '../../ja/demos/inlineEditProject';

export default {
  title: '專案名稱',
  titleValue: '春季新品專頁',
  titleEmpty: '請輸入專案名稱',
  summary: '概要',
  summaryPlaceholder: '填寫概要',
  owner: '負責人',
  ownerValue: '陳怡君',
  comments: {
    save: '儲存由使用端負責。回傳失敗訊息（{ error }）時，會顯示在欄位下方並繼續編輯',
    multiline: '可以寫多行的欄位。Enter 是換行，儲存則按 Ctrl / ⌘ + Enter 或「儲存」按鈕',
    readOnly: '對沒有權限的人，以相同的外觀只顯示值',
  },
} satisfies typeof ja;
