import type ja from '../ja/uiGeneration';

export default {
  lead: '用於生成式 AI 創作畫面的元件。送出的生成所排成的佇列，以及排列完成圖片的縮圖清單。兩者的內容都由使用端保存。元件不負責生成，只負責繪製，以及按下、消失時的後續處理。',
  queue: {
    title: '生成佇列',
    intro: '`GenerationQueue` 會把送出的生成逐列排出，並把剩餘與失敗的數量寫進即時區域。列的結構與 `UploadList` 相同，傳入階段（`status`）與進度（`progress`，0〜1）。',
    exampleTitle: '送出 3 個',
    exampleDescription: '會依序逐一進行，第 2 個會在中途失敗。失敗的列可用「重新生成」重試。「×」在等待中與生成中的列上是取消生成，在已完成的列上則是移除。',
    notes: [
      '列的名稱（`name`）也會放進按鈕的名稱（「取消生成 夜晚的港口」）。不要把提示詞原樣放入，請像開頭或標題那樣寫得簡短。',
      '進度未知期間不要傳入 `progress`。進度條會變成「不知道進行到哪裡」的動態，並以文字寫出階段。',
      '摘要會像「剩餘 2 個，1 個失敗」這樣，說出尚未結束的數量。已完成的列要留下，還是移到結果清單後把列移除，由使用端決定。',
      '即使清單是空的，即時區域也要保留。在佇列時有時無的畫面中，不要卸除元件，而是傳入空的 `items`（之後才加入的區域，有時不會被朗讀）。',
    ],
  },
  thumbnails: {
    title: '縮圖清單',
    intro: '`ThumbnailGrid` 會把圖片排成配合容器寬度的格狀。除了生成的圖片，也能用在照片庫或素材清單。傳入 `onOpen` 後，圖片會變成按鈕，並通知按下的圖片的編號。',
    exampleTitle: '開啟與刪除圖片',
    exampleDescription: '按下圖片後，檢視器會從該圖片開始顯示。按下「刪除」後，格子會消失，焦點會移到來到同一位置的圖片。',
    notes: [
      '圖片按鈕的名稱是 `alt`。請寫成看得出是什麼圖片的文字（不要寫成「圖片 1」）。',
      '說明（`caption`）與操作（`actions`）放在圖片的下方。沒有做成疊在圖片上、只有游標移上去時才顯示的設計（用手指或鍵盤時不容易發現）。',
      '操作的按鈕，要在名稱中寫出是哪一張圖片。即使看得到的文字同樣是「刪除」，也要用 `aria-label` 區分成「刪除「集合的全貌」」這樣。',
      '按下操作的圖片從清單中消失後，會把焦點移到來到同一位置的圖片（格子都沒有了，就移到清單本身）。中間要加入確認對話框時，由對話框那一側決定關閉之後的去處。',
      '格子的比例是 `ratio`（預設為正方形）。比例不同的圖片，預設會填滿格子並裁掉邊緣（`fit="cover"`）。想顯示完整圖片時（比較生成的圖片），用 `fit="contain"`。',
      '畫面外的圖片，在接近之前不會載入（`loading="lazy"`）。',
    ],
  },
  choose: {
    title: '該用哪一個',
    tableCaption: '顯示進度的元件與排列圖片的元件的選用方式',
    head: { part: '元件', when: '適用場合' },
    rows: [
      { part: 'GenerationQueue', when: '逐一顯示所送出的生成（耗時的處理）進度的地方' },
      { part: 'UploadList', when: '上傳所選檔案期間，顯示進度的地方' },
      { part: 'ThumbnailGrid', when: '把圖片排成格狀，用來開啟、對各張圖片操作的地方（生成的結果、照片庫）' },
      { part: 'ImageViewer', when: '把 1 張圖片放大檢視、縮放，並前後切換的地方（按下縮圖之後）' },
      { part: 'ProductGrid', when: '像商品那樣，圖片附有名稱、價格與連結的地方' },
    ],
  },
  codeCaption: '用法',
  code: `import { Button, GenerationQueue, ImageViewer, ThumbnailGrid } from '@genelab/gassan';

<GenerationQueue
  items={jobs} // [{ id, name: '夜晚的港口', detail: '4 張', status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>

<ThumbnailGrid
  label="生成的圖片"
  items={images} // [{ id, src, alt, caption: '種子 1201' }, ...]
  fit="contain"
  onOpen={setViewing} // 按下的圖片的編號
  actions={(image) => (
    <Button size="sm" aria-label={\`刪除「\${image.alt}」\`} onClick={() => remove(image.id)}>
      刪除
    </Button>
  )}
/>
<ImageViewer open={viewing !== null} onOpenChange={() => setViewing(null)} label="生成的圖片" images={images} index={viewing ?? 0} onIndexChange={setViewing} />`,
  a11yCaption: '生成佇列與縮圖清單的行為',
} satisfies typeof ja;
