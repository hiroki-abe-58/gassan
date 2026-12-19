import type ja from '../ja/richText';

export default {
  lead: 'RichTextEditor 是用來撰寫帶有粗體、標題、項目符號清單、引用、程式碼與連結的內容的欄位。值是只含固定元素的 HTML，由 RichTextContent 安全地顯示。適合用在文章或公告的內文、留言與商品說明。',
  gallery: {
    title: '範例',
    intro: '可以用 `tools` 限定工具。限定之後，即使用貼上的方式，也加不進不在其中的格式。',
    items: {
      basic: '全部工具',
      compact: '限定工具（適合留言）',
      disabled: '無法使用',
    },
    samples: {
      placeholder: '撰寫內文',
      commentPlaceholder: '撰寫留言',
      disabledValue: '<p>已發布的文章<strong>無法在這裡修改</strong>。</p>',
    },
  },
  page: {
    title: '在表單中',
    intro: '放進 `Modal.Field` 後，標籤會成為欄位的名稱，說明與錯誤也會與欄位關聯。把 `onValueChange` 收到的 HTML 直接儲存，顯示時傳給 `RichTextContent`。',
    exampleTitle: '公告內文',
    exampleDescription: '寫下的內容會直接出現在下方的顯示與值。從其他頁面複製文字貼上時，顏色與文字大小會被去除，只保留標題與項目符號清單。',
  },
  formats: {
    title: '工具與值的元素',
    intro: '值裡會出現的元素，只有下表所列的元素，以及段落（`p`）、清單項目（`li`）、換行（`br`）、行內程式碼（`code`）。除了連結的 `href` 之外，不帶任何屬性。',
    tableCaption: '工具與寫入值的元素',
    head: { tool: 'tools 的名稱', element: '值的元素', note: '補充說明' },
    notes: {
      bold: '即使以 `b` 傳入，也會統一為 `strong`',
      italic: '即使以 `i` 傳入，也會統一為 `em`',
      underline: '',
      strike: '`strike` 與 `del` 也會統一為 `s`',
      link: '連結位址只接受 http、https、mailto、tel，以及以 `/` 或 `#` 開頭的位址。不帶 `target` 等屬性',
      heading: '`h1` 會統一為 `h2`（避免與頁面標題重複）',
      subheading: '`h4`〜`h6` 會統一為 `h3`',
      bulletList: '',
      numberList: '',
      quote: '內部是段落',
      codeBlock: '內部只有文字與換行',
    },
  },
  content: {
    title: '顯示與伺服器端的檢查',
    body: [
      '把儲存的 HTML 傳給 `RichTextContent`。它不直接插入 HTML，而是只把固定的元素組成 React 元素，所以即使內容在儲存後遭到竄改，也不會輸出 script 或事件屬性。',
      '伺服器收到的值，在儲存前先交給 `sanitizeRichText` 處理。沒有經過編輯欄位就送來的值，也會整理成相同的形式。這個函式不使用 DOM，所以在伺服器上也能直接執行。傳入 `tools` 時，只保留與欄位相同的格式。',
      '顯示的文字會在文節（詞語）邊界換行。程式碼的內容則照原樣顯示。',
    ],
  },
  keys: {
    title: '鍵盤操作',
    tableCaption: 'RichTextEditor 的鍵盤操作',
    head: { key: '按鍵', action: '動作' },
    rows: [
      { key: 'Ctrl / ⌘ + B、I、U', action: '粗體、斜體、底線（僅限工具中有的項目）' },
      { key: 'Ctrl / ⌘ + K', action: '開啟連結視窗。游標在連結內時，會帶入目前的連結位址' },
      { key: 'Ctrl / ⌘ + Z', action: '復原' },
      { key: 'Ctrl / ⌘ + Shift + Z、Ctrl + Y', action: '重做' },
      { key: 'Enter', action: '新增段落或下一個項目。在空白的項目、引用中的空白段落、程式碼結尾的空白行，則回到段落' },
      { key: 'Shift + Enter', action: '不分段，只換行' },
      { key: 'Backspace', action: '在標題、項目、引用、程式碼的開頭，把該行變回段落' },
      { key: 'Tab', action: '前往下一個元件。不會把焦點困在欄位裡' },
      { key: 'Shift + Tab', action: '移到工具列。以 ← → 選擇工具，以 Home / End 移到兩端' },
      { key: 'Esc', action: '只關閉連結視窗並回到欄位。不會關閉外層的模態視窗' },
    ],
  },
  behavior: {
    title: '值、貼上與復原',
    body: [
      '`onValueChange` 收到的是整理成只含固定元素的 HTML。一個字都沒有時是空字串，所以必填的驗證只要看是否為空即可。',
      '貼上的 HTML 在進入欄位前會經過同一個函式。顏色、文字大小、script、圖片會被去除，只保留標題、項目符號清單這類結構。貼進程式碼裡時，則以文字加入。',
      '「復原」的紀錄由欄位自行保存。連續輸入的文字會合併成一次，用工具做的變更與貼上則各算一次。',
      '輸入法組字期間，不會改寫欄位的內容。確認組字的 Enter 也不會讓該行回到段落。',
      '不提供建立圖片、表格、巢狀清單的工具，也不提供拖曳操作。傳入的值裡已有的巢狀清單，會原樣保留。',
    ],
  },
  a11yCaption: '富文字滿足的規格',
} satisfies typeof ja;
