import type ja from '../ja/files';

export default {
  lead: '檔案管理，以及 CSV 匯入。這是商務應用程式少不了的「存放、搜尋、整理檔案」與「批次匯入試算表資料」，做成了可以放進應用程式外框（P-12）中的內容。檔案的儲存與資料的新增都留給應用程式自行處理，頁面只負責傳出位置與操作、維持流程、朗讀狀態。',
  manager: {
    title: '檔案管理',
    intro: '依序疊放資料夾路徑、搜尋欄與檢視切換、檔案清單（U-44）、上傳進度（U-45）、已使用空間的頁面。目前的資料夾以 `path`（從最上層依序排列的資料夾）接收，其中的內容以 `items` 接收。按下資料夾會呼叫 `onNavigate`，所以要接收後換掉 `path` 與 `items`。操作只會顯示有傳入的部分：傳入 `onUpload` 會出現「上傳」按鈕與拖放用的放置區，傳入 `onCreateFolder` 會出現「新增資料夾」，傳入 `onRename` 與 `onDelete` 會在項目的選單中出現「重新命名」與「刪除」。每一個都一樣，回傳失敗的訊息（`{ error }`）時，會顯示在視窗中，並且不關閉視窗。切換資料夾後，已選取的項目會取消選取，焦點會移到路徑中目前的資料夾。',
    code: `import { useState } from 'react';
import { FileManagerPage, type FileFolder } from '@genelab/gassan';

import { createFolder, deleteItems, renameItem, useFolder, useUploads } from './api'; // 讀取、變更資料夾的內容

export function Files() {
  const [path, setPath] = useState<FileFolder[]>([]); // 從最上層依序排列的資料夾。空陣列代表最上層
  const [search, setSearch] = useState('');
  const folderId = path.at(-1)?.id ?? null;
  const { items, isLoading, usage } = useFolder(folderId, search);
  const uploads = useUploads(folderId);
  return (
    <FileManagerPage
      path={path}
      onNavigate={(id) => {
        // 如果是路徑中的資料夾就回到那裡，如果是清單中的資料夾就前進 1 層
        const index = path.findIndex((folder) => folder.id === id);
        const opened = items.find((item) => item.id === id);
        setPath(id === null ? [] : index >= 0 ? path.slice(0, index + 1) : opened ? [...path, { id, name: opened.name }] : path);
        setSearch('');
      }}
      items={items}
      loading={isLoading}
      search={search}
      onSearch={setSearch}
      onOpenFile={(item) => window.open(\`/files/\${item.id}\`)}
      onUpload={uploads.start}
      uploads={uploads.items}
      onUploadCancel={uploads.cancel}
      onUploadRetry={uploads.retry}
      onUploadRemove={uploads.remove}
      // 回傳失敗的訊息時，會顯示在視窗中，並且不關閉視窗
      onCreateFolder={async (name) => ((await createFolder(folderId, name)).ok ? undefined : { error: '已有同名的資料夾' })}
      onRename={(item, name) => renameItem(item.id, name)}
      onDelete={(targets) => deleteItems(targets.map((item) => item.id))}
      usage={usage} // { used, total }（位元組）
    />
  );
}`,
  },
  import: {
    title: 'CSV 匯入',
    intro: '以選擇檔案 → 對應欄位 → 確認內容 → 完成這 4 個步驟進行的頁面。以 `fields` 傳入要匯入的欄位後，會依檔案的標題對應各欄（別名可以寫在 `aliases`），並以必填的值與 `validate` 逐列檢查。需要修正的列，會在匯入之前以檔案中的列號顯示。傳給 `onImport` 的只有不需要修正的列，形式是以欄位的 `key` 為鍵的物件。被伺服器拒絕的列，以 `failures`（在所傳入的列之中的位置與原因）回傳後，會顯示在完成的步驟中。檔案在瀏覽器內讀取，字元編碼（UTF-8、Shift_JIS、UTF-16）與分隔符號（逗號、Tab、分號）會自動判別。',
    code: `import { ButtonLink, ImportPage, type ImportField } from '@genelab/gassan';

const FIELDS: ImportField[] = [
  { key: 'company', label: '公司名稱', required: true, aliases: ['公司', '公司名'] },
  {
    key: 'email',
    label: '電子郵件地址',
    aliases: ['電子郵件', 'email'],
    validate: (value) => (value === '' || /^\\S+@\\S+\\.\\S+$/.test(value) ? null : '請確認電子郵件地址的格式'),
  },
  { key: 'seats', label: '席次', validate: (value) => (value === '' || /^[1-9]\\d*$/.test(value) ? null : '請輸入 1 以上的數字') },
];

export function ImportCustomers() {
  return (
    <ImportPage
      title="匯入客戶"
      fields={FIELDS}
      templateHref="/customers/template.csv"
      maxRows={5000}
      // rows 是 [{ company: '吳記商行', email: '…', seats: '12' }, ...]。值會維持字串傳入
      onImport={async (rows) => {
        const result = await api.importCustomers(rows);
        if (!result.ok) return { error: '無法匯入。請稍後再試一次。' };
        // 被伺服器拒絕的列，以在 rows 之中的位置與原因回傳
        return { imported: result.created, failures: result.rejected.map((row) => ({ index: row.index, message: row.reason })) };
      }}
      doneActions={<ButtonLink href="/customers" variant="primary">前往客戶清單</ButtonLink>}
    />
  );
}`,
  },
  csv: {
    title: 'CSV 的讀寫',
    intro: '匯入頁面所使用的讀寫功能，也可以單獨使用。`readCsvFile` 把檔案、`parseCsv` 把字串轉成列的陣列。`toCsv` 把列的陣列轉成 CSV 字串。為了能直接用試算表軟體開啟，會加上 BOM 與 CRLF；以看起來像公式的字元（`=` `+` `-` `@`）開頭的儲存格，會在開頭加上 1 個單引號，避免被當成公式執行。',
    code: `import { parseCsv, readCsvFile, toCsv } from '@genelab/gassan';

// 讀取：會讀取引號內的逗號與換行，分隔符號由第 1 列判別
parseCsv('公司名稱,備註\\n"青山, 工業","第 1 行\\n第 2 行"');
// → [['公司名稱', '備註'], ['青山, 工業', '第 1 行\\n第 2 行']]

// 從檔案讀取：無法以 UTF-8 讀取時，改以 Shift_JIS 讀取（可用 encoding 更換）
const rows = await readCsvFile(file);

// 匯出：加上 BOM 與 CRLF，看起來像公式的儲存格不會被當成公式執行
const csv = toCsv([
  ['公司名稱', '席次'],
  ['吳記商行', 12],
]);
const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));`,
  },
  samples: {
    nav: { files: '檔案' },
    files: {
      description: '團隊共用的檔案。',
      names: {
        contracts: '合約',
        design: '設計',
        estimate: '報價單_2026年度.pdf',
        minutes: '例會會議記錄.docx',
        storefront: '店面外觀.jpg',
        sales: '營收_10月.xlsx',
        memo: '備忘錄.txt',
        nda: '保密協議.pdf',
        master: '基本合約.pdf',
        logo: '標誌.png',
        banner: '橫幅_秋季.png',
      },
      types: { folder: '資料夾', pdf: 'PDF', doc: '文件', image: '圖片', sheet: '試算表', text: '純文字', other: '檔案' },
      download: '下載',
      downloaded: '已開始下載「{0}」（範例）',
      opened: '已開啟「{0}」（範例）',
      duplicate: '已有同名的項目',
      tooLarge: '超過 20 MB',
    },
    import: {
      entry: '匯入 CSV',
      title: '匯入客戶',
      description: '從 CSV 檔案批次新增客戶。',
      fields: { company: '公司名稱', email: '電子郵件地址', plan: '方案', seats: '席次' },
      aliases: { company: ['公司', '公司名', 'company'], email: ['電子郵件', 'email', 'e-mail'], seats: ['席位', 'seats'] },
      emailInvalid: '請確認電子郵件地址的格式',
      planInvalid: '請輸入 Free、Pro、Business 其中之一',
      seatsInvalid: '請輸入 1 以上的數字',
      duplicate: '已有同名的公司',
      newCompanies: ['若草貿易', '微光工坊'],
      back: '前往客戶清單',
    },
  },
  a11yCaption: '檔案管理與 CSV 匯入的行為',
} satisfies typeof ja;
