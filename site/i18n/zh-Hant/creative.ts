import type ja from '../ja/creative';

export default {
  lead: '創作工具的頁面。照片編輯是把裁切、色彩調整與濾鏡套用到 1 張照片上，再儲存。這是把元件（`ImageCropper`、`ImageAdjustPanel`、`ImageFilterPicker`、`ImagePreview`、`ImageHistogram`）以頁籤與歷史紀錄整合起來的頁面。放在應用程式外框（`AppShell`）之中。',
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
  a11yCaption: '照片編輯頁面的規格',
  samples: {
    nav: '照片編輯',
    title: '編輯照片',
    description: '裁切、調整顏色，然後儲存。',
    crumb: '照片',
    alt: '編輯中的圖片。漩渦狀的圖樣',
    saved: '已儲存（在這個範例中，不會送到任何地方）',
  },
} satisfies typeof ja;
