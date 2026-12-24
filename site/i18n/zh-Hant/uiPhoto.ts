import type ja from '../ja/uiPhoto';

export default {
  lead: 'ImageCropper 是用圖片上的框來決定裁切範圍的元件。也能每次旋轉 90 度，以及水平、垂直翻轉。裁切後的圖片以 renderImage 匯出（Canvas 2D，沒有增加相依套件）。要在伺服器端裁切時，以 cropPixels 取得像素範圍。',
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
  render: {
    title: '匯出',
    body: [
      '`renderImage(source, options)` 會把裁切、旋轉與翻轉套用到像素上，並回傳 `Blob`。`source` 可以傳入 URL、`File`（`Blob`）、`img`、`canvas`、`ImageBitmap`。',
      '以 `type` 與 `quality` 決定格式，以 `maxSize` 決定長邊的上限。JPEG 無法保留透明，所以會以白色填滿背景（可以用 `background` 更換）。',
      '不同來源（origin）的圖片，只有能以 CORS 讀取的才能匯出。要在 `ImageCropper` 顯示同一張圖片時，請傳入 `crossOrigin`。',
      '要在伺服器端裁切時，以 `cropPixels(crop, 寬, 高)` 取得像素範圍（從旋轉、翻轉後圖片的左上角算起），連同旋轉與翻轉一起送出。',
    ],
  },
  keys: {
    title: '鍵盤操作',
    intro: '裁切框與把手全都是按鈕。以 Tab 在其間移動，以方向鍵調整位置。',
    tableCaption: '裁切的鍵盤操作',
    head: { part: '部位', key: '按鍵', action: '動作' },
    rows: [
      { part: '裁切框', key: '方向鍵', action: '裁切框每次移動圖片的 1%' },
      { part: '角與邊的把手', key: '方向鍵', action: '該角或邊每次移動圖片的 1%' },
      { part: '裁切框與把手', key: 'Shift + 方向鍵', action: '每次移動 10%' },
      { part: '數值欄位', key: '↑ / ↓', action: '每次變更 1 像素' },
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
    ],
  },
  codeCaption: '用法',
  code: `import { ImageCropper, renderImage, type ImageCrop } from '@genelab/gassan';

const [crop, setCrop] = useState<ImageCrop>();

<ImageCropper
  label="裁切個人檔案圖片"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
/>

// 把裁切後的圖片匯出為 JPEG（長邊最多 512 像素）
const blob = await renderImage(file, { crop, type: 'image/jpeg', quality: 0.9, maxSize: 512 });`,
  a11yCaption: '照片編輯元件的規格',
} satisfies typeof ja;
