import type ja from '../ja/inlineEdit';

export default {
  lead: 'InlineEdit 是用來就地修改標題或名稱的元件。平常顯示為文字，按下後原處就變成輸入欄位。不必前往設定畫面就能修改，所以適合用在清單頁或詳細資料頁的標題。',
  gallery: {
    title: '範例',
    intro: '顯示狀態是一個並排文字與鉛筆圖示的按鈕。文字的大小與粗細繼承自周圍，所以也能放進標題裡。',
    items: {
      basic: '單行',
      empty: '空白（未設定）',
      multiline: '多行',
      readOnly: '唯讀',
    },
    samples: {
      label: '頁面標題',
      value: '季度計畫',
      noteLabel: '備註',
      note: '在下週的例會前確認數字。\n由業務與財務負責。',
    },
  },
  page: {
    title: '在頁面中',
    intro: '儲存由使用端以 `onSave` 進行。回傳失敗訊息時，會顯示在欄位下方，並保留已輸入的文字，可以繼續編輯。',
    exampleTitle: '專案詳細資料',
    exampleDescription: '把名稱清空後儲存，會顯示錯誤。概要可以寫多行。負責人為唯讀。',
  },
  keys: {
    title: '鍵盤操作',
    tableCaption: 'InlineEdit 的鍵盤操作',
    head: { key: '按鍵', action: '動作' },
    rows: [
      { key: 'Enter / Space', action: '從顯示狀態的按鈕進入編輯（選取全部內容）' },
      { key: 'Enter', action: '儲存並回到顯示狀態（輸入法組字中不會儲存）。在多行欄位中則是換行' },
      { key: 'Ctrl / ⌘ + Enter', action: '在多行欄位中，儲存並回到顯示狀態' },
      { key: 'Esc', action: '取消並回到顯示狀態。已輸入的文字會捨棄。不會關閉外層的模態視窗' },
      { key: 'Tab', action: '前往「儲存」「取消」按鈕。只是離開欄位的話，既不儲存也不取消' },
    ],
  },
  behavior: {
    title: '儲存與焦點',
    body: [
      '進入編輯時把焦點移到欄位，離開時移到顯示狀態的按鈕。只用鍵盤操作，也不會迷失目前所在的位置。',
      '值沒有改變時，不呼叫 `onSave` 就直接關閉。儲存期間欄位為唯讀，不會重複送出。',
      '沒有做成離開欄位時就儲存。因為如果按錯，或只是去看一下其他欄位，值就跟著改變，會在沒察覺的情況下被儲存。',
    ],
  },
  a11yCaption: '就地編輯滿足的規格',
} satisfies typeof ja;
