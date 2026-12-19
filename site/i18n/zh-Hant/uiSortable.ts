import type ja from '../ja/uiSortable';

export default {
  lead: '由使用者決定順序的畫面元件。用來調整步驟或設定順序的清單，以及在各欄之間移動工作的看板。兩者都不只能拖曳，也能從選單與鍵盤以同樣的方式移動。',
  sortable: {
    title: '可調整順序的清單',
    intro: 'SortableList 會在項目前面放一個「把手」。拖曳把手時，項目的複本會跟著指標，原本的項目則先移到放置的位置。放開後，會以移動後的順序呼叫 onReorder。順序由使用端保存。',
    exampleTitle: '發布流程',
    exampleDescription: '抓住把手上下拖曳。按下把手，會開啟「前移一位、後移一位、移到最前、移到最後」的選單。',
    horizontalTitle: '橫向排列',
    horizontalDescription: '以 orientation="horizontal" 排成一列。用在決定表格各欄順序或頁籤順序的地方。',
    keysCaption: '把手的操作',
    head: { key: '操作', action: '動作' },
    rows: [
      { key: '拖曳', action: '項目移到放置的位置。放開即確定，按 Esc 取消' },
      { key: 'Enter / Space、點擊', action: '開啟選單，選擇要移到哪裡' },
      { key: 'Alt + ↑ ↓（橫向清單為 ← →）', action: '每次移動一位' },
    ],
    notes: [
      '為了讓無法拖曳的人也能調整順序，一律提供選單與按鍵（WCAG 2.5.7）。不要隱藏把手而做成「只能拖曳」。',
      '每次移動都會朗讀名稱與新位置，例如：已將「發布」移到 5 項中的第 2 位。itemLabel 要傳入能分辨項目的名稱。',
      '拖曳時靠近容器的邊緣，容器就會捲動。即使清單很長，也能一邊捲動一邊決定放置的位置。',
      '橫向清單不換行。無法用來調整會換成多列的格狀排列的順序。',
    ],
  },
  kanban: {
    title: '看板',
    intro: 'KanbanBoard 把欄橫向排開，讓卡片在欄內與各欄之間移動。移動方式與可調整順序的清單相同，把手的選單會多出移到其他欄的項目。移動後，會以移動後的欄呼叫 onMove。',
    exampleTitle: '開發看板',
    exampleDescription: '抓住卡片的把手，拖曳到其他欄。空的欄也能放。欄放不下時，可橫向捲動看板。',
    keysCaption: '卡片把手的操作',
    head: { key: '操作', action: '動作' },
    rows: [
      { key: '拖曳', action: '在欄內或往其他欄移動。卡片拖到哪一欄上方，該欄的外框就會變色' },
      { key: 'Enter / Space、點擊', action: '開啟選單，包含欄內的移動，以及移到其他欄最前面的項目（例如移到「已完成」）' },
      { key: 'Alt + ↑ ↓', action: '在欄內每次移動一位' },
      { key: 'Alt + ← →', action: '移到相鄰欄的相同位置（沒有該位置時移到最後）' },
    ],
    notes: [
      '卡片的內容可用 renderItem 自由繪製。開啟卡片的操作，要以連結或按鈕的形式放在內容裡（不要讓整張卡片都能按，否則會和把手混淆）。',
      '要在欄的下方放置「新增卡片」這類操作時，傳入 columnFooter。',
      '欄的計數方式與上限規則，不由元件決定。由使用端查看 onMove 收到的結果，決定是否接受（不更動 columns 的話，卡片會回到原處）。',
    ],
  },
  choose: {
    title: '該用哪一個',
    tableCaption: '調整順序元件的選用方式',
    head: { part: '元件', when: '適用場合' },
    rows: [
      { part: 'SortableList', when: '決定單一序列順序的地方（步驟、優先順序、表格的欄、顯示在首頁的項目）' },
      { part: 'KanbanBoard', when: '在依狀態區分的各欄之間，移動工作或案件的地方（任務、招募甄選、商談階段）' },
      { part: 'DataTable 的排序', when: '只依值的大小重新排列的地方（不是由使用者決定順序）' },
    ],
  },
  codeCaption: '用法',
  code: "import { KanbanBoard, SortableList } from '@genelab/gassan';\n\n// 可調整順序的清單（順序由使用端保存）\n<SortableList\n  label=\"發布流程\"\n  items={steps}\n  itemKey={(step) => step.id}\n  itemLabel={(step) => step.title}\n  renderItem={(step) => <StepRow step={step} />}\n  onReorder={(next) => setSteps(next)}\n/>\n\n// 看板\n<KanbanBoard\n  label=\"開發看板\"\n  columns={columns} // [{ id: 'todo', label: '未開始', items: [...] }, ...]\n  itemKey={(task) => task.id}\n  itemLabel={(task) => task.title}\n  renderItem={(task) => <TaskCard task={task} />}\n  onMove={(next, move) => {\n    setColumns(next);\n    save(move); // { id, from: { column, index }, to: { column, index } }\n  }}\n/>",
  a11yCaption: '調整順序的行為',
} satisfies typeof ja;
