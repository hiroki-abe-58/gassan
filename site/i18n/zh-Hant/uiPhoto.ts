import type ja from '../ja/uiPhoto';

export default {
  lead: 'ImageCropper 是用圖片上的框來決定裁切範圍的元件。也能每次旋轉 90 度，以及水平、垂直翻轉。顏色以 ImageAdjustPanel 的滑桿與 ImageFilterPicker 的濾鏡決定，並由 ImagePreview 即時顯示。LayerPanel 是圖層的清單，MaskPainter 是用來塗抹修改範圍的筆刷。編輯後的圖片以 renderImage、疊合後的圖片以 flattenLayers、遮罩以 renderMask 匯出（Canvas 2D，沒有增加相依套件）。',
  cropper: {
    title: '裁切、旋轉與翻轉',
    intro:
      '`ImageCropper` 可以抓住裁切框來移動，並用角與邊上的把手改變大小。傳入 `aspect` 後，會固定長寬比。值（`ImageCrop`）是相對於旋轉、翻轉後圖片的比例（0〜1），所以不受圖片的像素數或畫面上顯示的大小影響。',
    exampleTitle: '選擇長寬比後裁切',
    exampleDescription: '移動裁切框後按下「裁切並匯出」，裁切後的圖片會顯示在下方。',
  },
  avatar: {
    title: '圓形的裁切框',
    intro:
      '`shape="round"` 會把裁切框固定為正方形，並顯示成圓形（適合頭像）。值仍然是矩形，所以裁成圓形要由顯示的一方處理。把 `rotate`、`flip`、`fields` 設為 `false`，就不會顯示對應的按鈕或欄位。',
    exampleTitle: '個人檔案圖片',
    exampleDescription: '拿掉翻轉按鈕與數值欄位的精簡配置。',
  },
  adjust: {
    title: '色彩調整',
    intro:
      '`ImageAdjustPanel` 會排列亮度、對比、飽和度、色溫、色調、褪色、懷舊的滑桿。值（`ImageAdjustments`）的每一項都以 0 表示「不變更」。傳給 `ImagePreview` 的 `adjustments` 後，不必重新產生像素，就能即時顯示。以 `controls` 決定要顯示的滑桿與順序。',
    exampleTitle: '以滑桿調整後匯出',
    exampleDescription: '移動滑桿，上方的圖片會立刻改變。按下「調整並匯出」，套用相同調整的圖片會顯示在下方。',
  },
  filters: {
    title: '濾鏡',
    intro:
      '`ImageFilterPicker` 會把編輯中的圖片縮小排列，並分別套上濾鏡來顯示。濾鏡（`ImageFilter`）是替一組調整取了名稱的東西。可以在內建的 7 個（`IMAGE_FILTERS`）之外，加上自己的濾鏡。',
    exampleTitle: '選擇濾鏡',
    exampleDescription: '在內建的 7 個之外，加上了「黃昏」。',
  },
  histogram: {
    title: '直方圖',
    intro:
      '`ImageHistogram` 會畫出亮度的分布。橫向是從暗（左）到亮（右），縱向是該亮度的像素數量。計數由 `readImageHistogram` 負責，以套用編輯後的圖片來計數。',
    exampleTitle: '一邊看分布一邊調整',
    exampleDescription: '提高亮度，山峰會往右靠；提高對比，山峰會往左右展開。',
  },
  layers: {
    title: '圖層清單',
    intro:
      '`LayerPanel` 可以選取圖層、切換顯示、鎖定、調整順序、變更名稱、變更不透明度。值（`ImageLayer` 的陣列）由使用端保存，每次變更時，以 `onLayersChange` 接收變更後的排列。第一個是最前面的圖層。不提供新增、刪除、複製的按鈕（請放在清單之外）。',
    exampleTitle: '疊合圖層',
    exampleDescription: '變更排列、顯示與不透明度，上方的圖片（以 flattenLayers 疊合而成）就會改變。「背景」已經鎖定，所以無法變更名稱與不透明度。',
  },
  mask: {
    title: '遮罩筆刷',
    intro:
      '`MaskPainter` 用筆刷在圖片上描畫，來塗抹範圍。用於生成式 AI 的局部重繪（inpainting），決定要修改的地方。值（`MaskStroke` 的陣列）是以相對於圖片的比例保存的筆畫，所以不受圖片的像素數或畫面上顯示的大小影響。',
    exampleTitle: '塗抹要重繪的範圍',
    exampleDescription: '在圖片上描畫來塗抹。按下「匯出遮罩」，塗抹的部分是白色、其餘是黑色的圖片會顯示在下方。',
  },
  render: {
    title: '匯出',
    body: [
      '`renderImage(source, options)` 會把裁切、旋轉、翻轉、色彩調整與濾鏡套用到像素上，並回傳 `Blob`。`source` 可以傳入 URL、`File`（`Blob`）、`img`、`canvas`、`ImageBitmap`。',
      '以 `type` 與 `quality` 決定格式，以 `maxSize` 決定長邊的上限。JPEG 無法保留透明，所以會以白色填滿背景（可以用 `background` 更換）。',
      '色彩調整與濾鏡，在畫面（`ImagePreview`、`ImageCropper`）與匯出時使用相同的算式。看到的樣子會原封不動地匯出。',
      '不同來源（origin）的圖片，只有能以 CORS 讀取的才能匯出。要在 `ImageCropper`、`ImagePreview` 顯示同一張圖片時，請傳入 `crossOrigin`。',
      '要在伺服器端編輯時，以 `cropPixels(crop, 寬, 高)` 取得像素範圍（從旋轉、翻轉後圖片的左上角算起），以 `imageColorMatrix(adjustments, filter)` 取得色彩矩陣（3 列 × 4 欄，顏色為 0〜1），再一起送出。',
      '`flattenLayers(layers, options)` 會把顯示中的圖層從最後面依序，以各自的不透明度疊合，合成 1 張圖片。傳入的是帶有圖片（`source`）、`visible`、`opacity` 的陣列，第一個是最前面的圖層。大小預設會配合最後面那個圖層的圖片，每個圖層都會拉伸到填滿整個範圍來繪製。',
      '`renderMask(strokes, { width, height })` 會把遮罩轉成圖片。預設是塗抹的部分為白色，其餘為黑色。以 `invert` 對調白色與黑色。傳入 `alpha` 後，會以透明取代黑色（適合以透明度接收範圍的 API。搭配 `invert` 使用時，只有塗抹的部分會變成透明）。大小請配合原圖的像素數。',
    ],
  },
  keys: {
    title: '鍵盤操作',
    intro: '裁切框與把手全都是按鈕。以 Tab 在其間移動，以方向鍵調整位置。調整的滑桿與濾鏡是原生的 range 與 radio。',
    tableCaption: '照片編輯的鍵盤操作',
    head: { part: '部位', key: '按鍵', action: '動作' },
    rows: [
      { part: '裁切框', key: '方向鍵', action: '裁切框每次移動圖片的 1%' },
      { part: '角與邊的把手', key: '方向鍵', action: '該角或邊每次移動圖片的 1%' },
      { part: '裁切框與把手', key: 'Shift + 方向鍵', action: '每次移動 10%' },
      { part: '數值欄位', key: '↑ / ↓', action: '每次變更 1 像素' },
      { part: '調整的滑桿', key: '方向鍵', action: '每次變更 1' },
      { part: '調整的滑桿', key: 'Home / End', action: '設為兩端的值' },
      { part: '濾鏡', key: '方向鍵', action: '移到相鄰的濾鏡並選取' },
      { part: '圖層的把手', key: 'Alt + ↑ / ↓', action: '把圖層往前、往後移動 1 層' },
      { part: '圖層的把手', key: 'Enter / Space', action: '開啟調整順序的選單' },
      { part: '圖層名稱', key: 'Enter / Esc', action: '開始編輯、儲存 / 取消' },
      { part: '遮罩塗抹區域', key: '方向鍵', action: '筆刷每次移動圖片的 1%（按住 Shift 為 5%）' },
      { part: '遮罩塗抹區域', key: 'Space / Enter', action: '開始塗抹、結束塗抹' },
      { part: '遮罩塗抹區域', key: 'Esc', action: '取消塗到一半的筆畫' },
      { part: '遮罩工具', key: '← / →', action: '移到相鄰的按鈕' },
    ],
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '裁切框與把手可以抓住拖曳。作為不必拖曳的操作方式，另外提供位置與大小的數值欄位（WCAG 2.5.7）。要隱藏欄位時（`fields={false}`），請準備替代的方式。',
      '裁切框的外側會變暗，呈現裁切後留下的部分。拖曳期間與取得焦點期間，會顯示三等分線。',
      '把手的可點按範圍是 48px，中心放在角與邊上。標記畫在裁切框的內側，所以即使在圖片的邊緣，焦點環也不會被截斷。',
      '傳入 `aspect` 期間，把手只剩四個角的 4 個。更換長寬比時，會把該長寬比下能放進圖片的最大裁切框放在中央。',
      '旋轉時，裁切框也會跟著旋轉，繼續裁切同一個位置。固定長寬比期間，會依旋轉後的方向，調整為符合長寬比的最大裁切框（正方形則維持不變）。',
      '翻轉會依目前看到的方向，做水平、垂直翻轉。',
      '以按鍵或按鈕變更後，會朗讀範圍的位置與大小（像素）。',
      '值不符合長寬比或圖片的範圍時（初始值、更換 `aspect` 時），會修正為符合的值，並以 `onValueChange` 通知。',
      '圖片載入完成之前，不會顯示裁切框與數值欄位（不知道像素數，就無法計算長寬比）。',
      '色彩調整只收錄能以逐像素的一次式（色彩矩陣）表示的項目。畫面上以 SVG 的濾鏡、匯出時以像素的計算，套用同一個矩陣。',
      '套用的順序是濾鏡 → 調整。調整之中依序是懷舊 → 飽和度 → 色溫與色調 → 對比 → 亮度 → 褪色。',
      '即使在兩端（±100），強度也控制在圖片仍然看得出來的程度（亮度與對比是 0.5〜1.5 倍）。',
      '以 0 為中心的滑桿，會從 0 填色到數值為止（`Modal.Slider` 的 `origin`）。',
      '選取中的濾鏡，除了顏色之外，也以標記與名稱的粗細來表示。',
      '直方圖會當作圖片來朗讀，並在說明中附上暗部、中間調、亮部的比例。被壓成全黑、全白的像素所形成的山峰（兩端），不計入縱向的刻度。',
      '`ImageCropper` 也可以傳入 `adjustments` 與 `filter`（能在調整後的顏色下決定裁切）。',
      '圖層的順序除了抓住拖曳之外，也能從選單與 Alt + 方向鍵調整（直接使用 `SortableList`）。',
      '圖層的顯示與鎖定，是每按一次就切換的按鈕（`aria-pressed`）。狀態也以標記的形狀（眼睛與加上斜線的眼睛、鎖上的鎖與打開的鎖）來表示。',
      '鎖定只會擋住名稱與不透明度。顯示與排列仍然可以變更。保護圖片本身是使用端的責任（查看 `locked`，停止編輯）。',
      '不透明度的滑桿只有 1 條，作用於選取中的圖層。沒有選取或已鎖定期間，無法移動。',
      '遮罩塗抹區域是 1 個按鈕。作為不必拖曳的塗抹方式，以方向鍵移動筆刷，以 Space / Enter 開始塗抹、結束塗抹（WCAG 2.5.7）。',
      '筆刷的粗細以相對於圖片寬度的比例保存。畫面上看到的粗細與匯出後的粗細，會是相同的比例。',
      '復原與重做以 1 條筆畫為單位（筆刷與橡皮擦都是）。「全部清除」也可以復原。',
      '橡皮擦不是把筆畫刪掉，而是加上一條「擦除的筆畫」。因為會依序重新繪製，所以擦掉之後還能在上面再塗。',
      '遮罩的顏色，是把主題的強調色以半透明疊上去。筆刷的圓形標記，是用深色的線夾住白色的線，讓它在任何圖片上都看得見。',
    ],
  },
  codeCaption: '用法',
  code: `import {
  ImageAdjustPanel,
  ImageCropper,
  ImageFilterPicker,
  renderImage,
  type ImageAdjustments,
  type ImageCrop,
  type ImageFilter,
} from '@genelab/gassan';

const [crop, setCrop] = useState<ImageCrop>();
const [adjustments, setAdjustments] = useState<ImageAdjustments>();
const [filter, setFilter] = useState<ImageFilter>();

<ImageCropper
  label="裁切個人檔案圖片"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
  adjustments={adjustments}
  filter={filter}
/>
<ImageFilterPicker label="濾鏡" src={url} onValueChange={(_id, next) => setFilter(next)} />
<ImageAdjustPanel label="色彩調整" onValueChange={setAdjustments} />

// 把編輯後的圖片匯出為 JPEG（長邊最多 512 像素）
const blob = await renderImage(file, { crop, adjustments, filter, type: 'image/jpeg', quality: 0.9, maxSize: 512 });

// 圖層：值由使用端保存。疊合後的圖片以 flattenLayers 匯出
<LayerPanel label="圖層" layers={layers} onLayersChange={setLayers} />
const flat = await flattenLayers(layers);

// 遮罩：把塗抹的筆畫轉成與原圖相同大小的黑白圖片
<MaskPainter label="重繪的範圍" src={url} alt="" value={strokes} onValueChange={setStrokes} />
const mask = await renderMask(strokes, { width: 1024, height: 1024 });`,
  a11yCaption: '照片編輯元件的規格',
} satisfies typeof ja;
