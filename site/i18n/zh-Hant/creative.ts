import type ja from '../ja/creative';

export default {
  lead: '創作工具的頁面。照片編輯是把裁切、色彩調整與濾鏡套用到 1 張照片上，再儲存。這是把元件（`ImageCropper`、`ImageAdjustPanel`、`ImageFilterPicker`、`ImagePreview`、`ImageHistogram`）以頁籤與歷史紀錄整合起來的頁面。圖片生成是把提示詞與設定的表單、佇列、結果清單整合起來的頁面（生成本身由使用端呼叫）。兩者都放在應用程式外框（`AppShell`）之中。',
  editor: {
    title: '照片編輯',
    intro:
      '`PhotoEditorPage` 以值（`PhotoEdits`：裁切、調整、濾鏡的 id）保存編輯內容，只有在按下儲存時才會產生像素。畫面上看到的圖片與儲存的圖片，使用相同的算式。儲存時，會把匯出的圖片（`Blob`）與編輯的值傳給 `onSave`，所以要送出圖片，還是只留下值、之後再接著編輯，由使用端決定。在範例中，可以切換工具來編輯，並試試復原與重做（即使儲存，也不會送到任何地方）。',
    code: `import { PhotoEditorPage } from '@genelab/gassan';

<PhotoEditorPage
  title="編輯照片"
  breadcrumbs={[{ label: '照片', href: '/photos' }, { label: '編輯' }]}
  src={photo.url} // 不同來源時，要能以 CORS 讀取
  alt={photo.alt}
  defaultValue={photo.edits} // 從上次儲存的編輯接著做
  output={{ type: 'image/jpeg', quality: 0.9, maxSize: 2048 }}
  onSave={async (image, edits) => {
    await api.upload(photo.id, image); // 套用編輯後的圖片
    await api.saveEdits(photo.id, edits); // 編輯的值（不變更原圖）
  }}
  actions={<ButtonLink href="/photos">取消</ButtonLink>}
/>`,
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '工具是 3 個頁籤（裁切、調整、濾鏡）。頁籤放在標題列，圖片與工具的面板排在它的下方。容器較寬時，調整與濾鏡的面板會排到圖片的旁邊。DOM 的順序在任何寬度下都相同。',
      '在裁切的頁籤中，圖片會變成 `ImageCropper`（裁切框、旋轉、翻轉、數值欄位）。比例從自由、1:1、4:3、16:9 之中選擇。可以用 `aspects` 更換選項，只傳入 1 個時，會固定為該比例，不顯示選項（頭像的話只傳 1:1）。',
      '在調整與濾鏡的頁籤中，圖片會變成 `ImagePreview`。因為不必重新產生像素，拖動滑桿的期間，圖片也會即時改變。',
      '「查看原本的顏色」是每按一次就切換的按鈕（`aria-pressed`）。按下的期間，會顯示沒有套用調整與濾鏡的圖片。裁切會保留，所以圖片的位置不會移動。值不會改變。變更值、復原、重做或切換工具後，會回到未按下的狀態。',
      '復原與重做是標題旁邊的按鈕。連續移動同一個滑桿的部分、連續移動裁切框的部分，會 1 次復原。旋轉、翻轉、濾鏡、重設、選擇比例則是每次復原 1 步（選擇比例會和因此改變的裁切框一起復原）。沒有可以復原的內容期間，會設為 `aria-disabled`，並保留焦點。復原了、重做了，都會朗讀出來。',
      '直方圖只在開啟調整的頁籤期間，以套用編輯後的圖片來計數。無法讀取像素的圖片（不同來源，且沒有 CORS），圖表會維持空白。',
      '儲存時，在按鈕處理的期間會顯示為處理中，讓它無法重複按下。`onSave` 回傳 `error`，或是無法匯出圖片時，會把原因顯示在頁面的上方，編輯內容原樣保留。',
      '儲存之後要前往哪裡、要不要顯示通知，由使用端決定（頁面不會移動）。',
      '圖層（`LayerPanel`）與遮罩（`MaskPainter`）沒有放進這個頁面。處理疊合圖片的畫面，或是塗抹重繪範圍的畫面，請組合元件來製作。',
    ],
  },
  generation: {
    title: '圖片生成',
    intro:
      '`GenerationStudioPage` 把提示詞與設定（尺寸、張數、種子）的表單、佇列（`GenerationQueue`）、結果清單（`ThumbnailGrid`）整合成 1 個頁面。頁面不負責生成。按下「生成」後，會把值（`GenerationRequest`）傳給 `onGenerate`，由使用端呼叫自己的 API，再重新傳入佇列（`jobs`）與結果（`results`）。範例不會真的生成。送出後佇列會往前進行，準備好的圖片會加進結果。',
    code: `import { Button, GenerationStudioPage } from '@genelab/gassan';

<GenerationStudioPage
  title="製作圖片"
  sizes={[
    { id: '1024x1024', label: '正方形' },
    { id: '1536x1024', label: '橫式' },
    { id: '1024x1536', label: '直式' },
  ]}
  maxCount={4}
  onGenerate={async (request) => {
    // request: { prompt, negativePrompt, size, count, seed }。受理後就返回（不等待完成）
    const job = await api.generate(request);
    if (!job.ok) return { error: job.message };
    addJob(job);
  }}
  jobs={jobs} // [{ id, name, detail, status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
  results={images} // [{ id, src, fullSrc, alt, caption: '種子 1201' }, ...]
  resultActions={(image) => (
    <Button size="sm" aria-label={\`刪除「\${image.alt}」\`} onClick={() => remove(image.id)}>
      刪除
    </Button>
  )}
/>`,
  },
  generationBehavior: {
    title: '圖片生成在設計上的考量',
    body: [
      '由上而下是設定的表單、佇列、結果。容器較寬時，表單會排在起始側，佇列與結果排在它的旁邊。DOM 的順序在任何寬度下都相同。',
      '提示詞是空的（只有空白）時，不會送出，而是把焦點移回欄位，並在欄位上顯示要修正的地方。不會在送出之前就先指責。也可以用 ⌘ / Ctrl + Enter 送出。',
      '提示詞與設定在送出之後也會保留。這是為了稍微修改後再生成一次。',
      '尺寸的選項用 `sizes` 傳入（模型能產生哪些尺寸，函式庫無從得知）。省略或只有 1 個時，不顯示欄位。張數最多到 `maxCount`（預設 4）。為 1 時，不顯示欄位。',
      '種子的欄位留空時，代表「不指定」（`seed: null`）。輸入相同的數字，可以再次產生相同的圖片。模型不處理種子時，用 `seed={false}` 移除欄位。「不希望出現的內容」（負向提示詞）的欄位，只在傳入 `negativePrompt` 時顯示。',
      '`onGenerate` 只要在受理後返回即可（不必等待完成）。返回之前，按鈕會顯示為處理中，讓它無法重複送出。回傳 `error` 時，會把原因顯示在表單的上方。',
      '進度在佇列中顯示。完成的通知（「剩餘 1 個」「全部完成」）由佇列的摘要朗讀。`jobs` 在空的時候也要傳入（為了從一開始就放好即時區域）。',
      '結果的圖片會在格子中完整顯示（不裁掉邊緣）。按下圖片後，可以在檢視器（`ImageViewer`）中放大檢視。傳入 `fullSrc` 後，檢視器會改用它。正在檢視的圖片以 id 記住，所以檢視期間即使有新的圖片加到前面，圖片也不會被換掉。',
      '各張圖片的操作（儲存、刪除、以此為基礎生成）用 `resultActions` 傳入。頁面沒有決定任何操作。',
      '塗抹重繪範圍（`MaskPainter`）與前後比較（`ImageCompare`），沒有放進這個頁面。',
    ],
  },
  a11yCaption: '創作工具頁面的規格',
  samples: {
    nav: '照片編輯',
    title: '編輯照片',
    description: '裁切、調整顏色，然後儲存。',
    crumb: '照片',
    alt: '編輯中的圖片。漩渦狀的圖樣',
    saved: '已儲存（在這個範例中，不會送到任何地方）',
    generation: {
      nav: '圖片生成',
      title: '製作圖片',
      description: '從提示詞製作圖片（這個範例不會真的生成）。',
      prompt: '曼德博集合、海馬谷、藍色與金色',
      sizes: { square: '正方形', wide: '橫式', tall: '直式' },
      alts: ['集合的全貌', '海馬谷', '分枝的末端', '象谷'],
      seed: '種子',
      remove: '刪除',
      removeNames: ['刪除「集合的全貌」', '刪除「海馬谷」', '刪除「分枝的末端」', '刪除「象谷」'],
    },
  },
} satisfies typeof ja;
