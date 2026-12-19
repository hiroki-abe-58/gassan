import type ja from '../ja/uiPanes';

export default {
  lead: '組成畫面的基礎元件。把操作排成一列的工具列、可拖曳調整大小的分割窗格、放在窄螢幕底部的導覽、即使有數千筆也能輕快捲動的清單。不只是管理後台，也能成為檔案管理、編輯器、手機應用程式這類占滿整個畫面的應用程式的骨架。',
  toolbar: {
    title: '工具列',
    intro: 'Toolbar 把其中的操作合併成一個 Tab 鍵的停留點。即使有 10 個操作，按一次 Tab 就能通過，在其中則以方向鍵移動。裡面可以放 Button、IconButton、Menu、Select 等任何元件，不必用專用的元件包起來。',
    exampleTitle: '格式工具列',
    exampleDescription: '以 Tab 進入，以 ←→ 移動，以 Home / End 移到兩端。無法使用的操作會被跳過，例如沒有可復原的內容時的「復原」。',
    keysCaption: '工具列的鍵盤操作',
    head: { key: '按鍵', action: '動作' },
    rows: [
      { key: 'Tab', action: '進入或離開工具列（停留在上次取得焦點的那一個操作上）' },
      { key: '← →', action: '移到上一個或下一個操作。到了端點會繞回另一端（縱向工具列為 ↑ ↓）' },
      { key: 'Home / End', action: '移到第一個或最後一個操作' },
    ],
    notes: [
      '在文字欄位、單選按鈕、滑桿這類本身會使用方向鍵的操作上，工具列不會攔截方向鍵。要放的話只放一個，並放在最後。',
      '想傳達無法使用的理由時，操作不要設為 disabled，而是設為 aria-disabled。它可以取得焦點，所以能讀到理由。',
      '具有按下狀態的按鈕要加上 aria-pressed。在工具列中，也會以底色與文字顏色標示。',
    ],
  },
  split: {
    title: '分割窗格',
    intro: 'SplitPane 並排兩個窗格，以中間的分隔線改變其中一方的大小。只有其中一方（primary）具有大小，另一方填滿剩餘的空間。加上 collapsible 就能收合。',
    exampleTitle: '資料夾、內文、詳細資料',
    exampleDescription: '左右之間的分隔線改變資料夾的寬度，上下之間的分隔線改變詳細資料的高度。把焦點移到分隔線上，也能以方向鍵移動。',
    keysCaption: '分隔線的鍵盤操作',
    head: { key: '按鍵', action: '動作' },
    rows: [
      { key: '← →（上下堆疊時為 ↑ ↓）', action: '每次移動 step（預設 16px）' },
      { key: 'Home / End', action: '移到下限（min）或上限（max）' },
      { key: 'Enter', action: '設為 collapsible 時，收合或還原成原本的大小' },
    ],
    notes: [
      '窗格只會裁切內容，不會捲動。溢出的內容，要在窗格中放置 ScrollArea 來捲動（作為窗格的直接子元素放置時，會填滿窗格的高度）。',
      '要記住大小時，以 onSizeChange 接收並儲存，下次開啟時傳給 defaultSize。',
      '可抓取的寬度是線的兩側各 4px（手指操作時為 12px）。線本身維持 1px，指標移到可抓取的範圍時會變成強調色。',
      '要分成 3 個以上時，在窗格中再放入 SplitPane。',
    ],
  },
  bottomNav: {
    title: '底部導覽',
    intro: 'BottomNav 是窄螢幕的應用程式中，用來在主要畫面之間切換的導覽。項目控制在 3〜5 個，圖示下方一律顯示名稱。寬螢幕交給側邊導覽（AppShell），只在窄螢幕顯示即可。',
    exampleTitle: '手機應用程式',
    exampleDescription: '開啟「通知」後，數字徽章就會消失。徽章只是裝飾，朗讀時會附加在名稱之後，讀作「通知 3 則未讀」。',
    notes: [
      '傳入 href 的項目會成為連結，沒有傳入的項目會成為按鈕。兩者在按下時都會呼叫 onSelect。',
      '加上 fixed 後會固定在畫面底端，並避開裝置底部的安全區域。內文下方要留出與導覽等高的空白。',
      '項目有 6 個以上時，開發階段會發出警告（在寬 320px 的畫面上名稱放不下，容易按錯）。',
    ],
  },
  virtualList: {
    title: '長清單',
    intro: 'VirtualList 只把捲動區域中看得見的項目及其前後放進 DOM。即使有 1 萬筆，繪製的也只有十幾筆，捲動則交給瀏覽器（捲軸與 ScrollArea 相同）。項目的高度要事先決定。',
    exampleTitle: '1 萬筆訂單',
    exampleDescription: '即使捲動，放進 DOM 的也只有看得見的十幾列。上方的按鈕以 scrollToIndex 捲動到看得見該項目的位置。',
    notes: [
      '項目帶有總數與位置（aria-setsize / aria-posinset）。即使有尚未繪製的項目，也能讀作「10000 筆中的第 42 筆」。',
      '每個項目的高度不同時，把函式傳給 itemSize。columns 設為 2 以上就會變成格狀排列（照片清單等）。',
      '每當看得見的範圍改變，就會呼叫 onRangeChange。可以用來在接近最後一個項目時載入後續內容。',
      '不用於有列與欄的表格。需要選取列或排序的清單，請使用 DataTable 與分頁。',
    ],
  },
  choose: {
    title: '該用哪一個',
    tableCaption: '基礎元件的選用方式',
    head: { part: '元件', when: '適用場合' },
    rows: [
      { part: 'Toolbar', when: '對同一對象的操作並排 3 個以上的地方（格式、切換檢視、對所選列的操作）' },
      { part: 'SplitPane', when: '像清單與內容、畫布與屬性這樣，要同時查看兩個窗格，並由使用者決定比例的地方' },
      { part: 'BottomNav', when: '在窄螢幕上，主要畫面有 3〜5 個的地方' },
      { part: 'VirtualList', when: '想讓超過數百筆的清單不分頁、連續顯示的地方（記錄檔、歷史紀錄、照片）' },
    ],
  },
  codeCaption: '用法',
  code: "import { BottomNav, IconButton, ScrollArea, SplitPane, Toolbar, ToolbarGroup, VirtualList } from '@genelab/gassan';\n\n// 工具列（裡面的操作可以是任何元件）\n<Toolbar label=\"格式\">\n  <ToolbarGroup label=\"文字\">\n    <IconButton label=\"粗體\" aria-pressed={bold} onClick={toggleBold}>\n      <BoldIcon />\n    </IconButton>\n    <IconButton label=\"斜體\" aria-pressed={italic} onClick={toggleItalic}>\n      <ItalicIcon />\n    </IconButton>\n  </ToolbarGroup>\n</Toolbar>\n\n// 分割窗格（高度加在容器上）\n<div style={{ blockSize: 480 }}>\n  <SplitPane\n    label=\"資料夾\"\n    defaultSize={240}\n    collapsible\n    start={\n      <ScrollArea label=\"資料夾\">\n        <FolderTree />\n      </ScrollArea>\n    }\n    end={<Messages />}\n  />\n</div>\n\n// 底部導覽\n<BottomNav label=\"主要\" items={items} current={screen} onSelect={setScreen} fixed />\n\n// 長清單\n<VirtualList\n  label=\"訂單紀錄\"\n  count={orders.length}\n  itemSize={44}\n  height={400}\n  renderItem={(index) => <OrderRow order={orders[index]} />}\n/>",
  a11yCaption: '基礎元件的行為',
} satisfies typeof ja;
