import type ja from '../ja/uiFiles';

export default {
  lead: '列出檔案與資料夾的清單，以及列出上傳中檔案的清單。用於檔案管理、附件、素材庫。項目與進度都由使用端保存，元件只負責繪製，以及通知按了什麼、選了什麼、拖放了什麼。',
  browser: {
    title: '檔案清單',
    intro: 'FileBrowser 會把傳入的項目（items）排成表格（view="list"）或格狀（view="grid"）。資料夾一律排在前面，同類之中依名稱排序。在表格檢視中，按下欄標題即可排序。',
    exampleTitle: '文件檔案',
    exampleDescription: '切換檢視後，選取的項目與排序都維持不變。按下名稱即可開啟，從「…」選擇各項目的操作。把電腦裡的檔案拖曳到清單上，就會疊上放置區。',
    notes: [
      '名稱會成為呼叫 onOpen 的按鈕。只想讓資料夾可以開啟時，用 canOpen 排除檔案（不製造按了也沒有反應的按鈕）。',
      '各項目的操作由 itemActions 回傳。它們會列在「…」選單裡，所以不會變成只有按右鍵才用得到的操作。要對選取的項目批次執行的操作，傳給 bulkActions。',
      '傳入 onDropFiles 後，只有在拖曳檔案期間才會疊上放置區。拖放無法用鍵盤操作，所以一定要另外放一個做同樣事情的按鈕（「上傳」）。',
      '較長的名稱維持 1 行，以「…」截斷。大小以符合語言的單位顯示，日期時間以 SiteProvider 的時區顯示。',
      '縮圖（thumbnail）只在格狀檢視中顯示。它被視為裝飾，項目的名稱仍然是檔案的名稱。',
    ],
  },
  uploads: {
    title: '上傳清單',
    intro: 'UploadList 會把上傳中的檔案逐列排出，並把整體進度寫進即時區域。上傳由使用端負責，傳給元件的是階段（status）與進度（progress，0〜1）。',
    exampleTitle: '上傳中',
    exampleDescription: '3 個檔案中有 1 個會在中途失敗。失敗的列可用「重新上傳」重試。「×」在等待中與上傳中的檔案上是取消上傳，在已完成的列上則是移除。',
    notes: [
      '進度未知期間不要傳入 progress。進度條會變成「不知道進行到哪裡」的動態，並以文字寫出階段。',
      '按下「取消上傳」或「移除」後，該列或按鈕會消失。焦點會移到同一位置的列；沒有任何列時，則移到清單本身。',
      '選擇檔案的地方，如果是表單欄位就用 FileDrop，如果是清單就用 FileBrowser 的放置區與按鈕。UploadList 只負責選擇之後的進度。',
    ],
  },
  choose: {
    title: '該用哪一個',
    tableCaption: '檔案相關元件的選用方式',
    head: { part: '元件', when: '適用場合' },
    rows: [
      { part: 'FileBrowser', when: '列出檔案與資料夾，用來開啟、選取與操作的地方（檔案管理、素材庫）' },
      { part: 'UploadList', when: '上傳所選檔案期間，逐一顯示各檔案進度的地方' },
      { part: 'FileDrop', when: '作為表單欄位，讓使用者選擇檔案的地方（附件、新增圖片）' },
      { part: 'TreeView', when: '一邊展開、收合，一邊瀏覽資料夾巢狀結構的地方（側邊欄的導覽）' },
      { part: 'DataTable', when: '不是檔案的紀錄表格（客戶、訂單）' },
    ],
  },
  codeCaption: '用法',
  code: `import { Button, FileBrowser, UploadList } from '@genelab/gassan';

<FileBrowser
  label="文件檔案"
  items={items} // [{ id, name, kind: 'folder' }, { id, name, size, modified, type }, ...]
  view={view} // 'list' 或 'grid'
  onOpen={(item) => (item.kind === 'folder' ? openFolder(item.id) : openFile(item))}
  selectable
  selected={selected}
  onSelectedChange={setSelected}
  bulkActions={(ids) => <Button size="sm" onClick={() => move(ids)}>移動</Button>}
  itemActions={(item) => [
    { value: 'rename', label: '重新命名', onSelect: () => rename(item) },
    { value: 'delete', label: '刪除', tone: 'danger', onSelect: () => remove(item) },
  ]}
  onDropFiles={upload}
/>

<UploadList
  items={uploads} // [{ id, name, size, status: 'uploading', progress: 0.45 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>`,
  a11yCaption: '檔案清單與上傳清單的行為',
} satisfies typeof ja;
