import type ja from '../ja/uiImage';

export default {
  lead: 'ImageZoom、ImageViewer 與 ImageCompare 是用來放大檢視圖片、翻閱多張圖片、比較兩張圖片的元件。適合用在商品照片、工程圖、檢查影像、加工前後這類想讓人看清圖片細節的畫面。',
  zoom: {
    title: '可放大的圖片',
    intro: '`ImageZoom` 把圖片放在可捲動的區域中。放大可以用按鈕、按鍵、按兩下、Ctrl 加滾輪、雙指捏合來進行。放大後的圖片以捲動來移動（手指、滾輪、按鍵、捲軸都照常有效）。',
    exampleTitle: '看清細節',
    exampleDescription: '在圖片上按兩下，會以按下的位置為中心放大成 2 倍。再按兩下，就回到全圖。',
  },
  viewer: {
    title: '圖片檢視器',
    intro: '`ImageViewer` 在佔滿整個視窗的模態視窗中，一次顯示一張圖片。以 `index` 決定要顯示的圖片。有多張時，可以用「上一項」「下一項」、方向鍵或手指滑動來切換。每張圖片都能像 `ImageZoom` 一樣放大。',
    exampleTitle: '從縮圖開啟',
    exampleDescription: '從按下的縮圖所對應的圖片開始顯示。關閉後，焦點會回到按下的縮圖。',
  },
  compare: {
    title: '前後比較',
    intro: '`ImageCompare` 把兩張圖片疊在一起，在分隔線的兩側分別顯示。適合用在照片調色、修復、設計變更這類要對照前後的畫面。',
    exampleTitle: '調色前後',
    exampleDescription: '按下圖片的任何位置，分隔線都會移到那裡。標籤的文字可以依圖片個別變更。',
  },
  keys: {
    title: '鍵盤操作',
    intro: '按鍵只在焦點位於元件內時有效。在頁面的其他地方按下按鍵，圖片不會跟著動。',
    tableCaption: '圖片元件的鍵盤操作',
    head: { part: '元件', key: '按鍵', action: '動作' },
    rows: [
      { part: 'ImageZoom', key: '+ / -', action: '放大、縮小（每次 1.5 倍）' },
      { part: 'ImageZoom', key: '0', action: '顯示全圖' },
      { part: 'ImageZoom', key: '方向鍵 / Space', action: '捲動放大後的圖片' },
      { part: 'ImageViewer', key: '← / →', action: '上一張、下一張圖片' },
      { part: 'ImageViewer', key: 'Home / End', action: '第一張、最後一張圖片' },
      { part: 'ImageViewer', key: 'Esc', action: '關閉' },
      { part: 'ImageCompare', key: '← / →', action: '分隔線每次移動 1%' },
      { part: 'ImageCompare', key: 'Home / End', action: '把分隔線移到兩端' },
    ],
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '放大只改變圖片的大小。移動則交給瀏覽器的捲動，所以手指、滾輪、觸控板、按鍵、捲軸與慣性全都照常有效。',
      '不論用哪種操作放大，指標下方的圖片都不會移動。雙指操作時是兩指的中點，使用按鈕與按鍵時則是捲動區域的中央，會留在原處。',
      '一般的滾輪操作不用來放大，以免想在圖片上捲動頁面的人被放大攔住。要用滾輪放大時，請按住 Ctrl（Mac 為 ⌘）。在觸控板上捏合也可以放大。',
      '捏合與拖曳的動作，都有按鈕與捲動可以替代。無法使用兩根手指的人，也能做到同樣的事。',
      '檢視器只載入目前這一張與相鄰的兩張。開啟之前，不會載入任何圖片。看不到的圖片，無論用 Tab 還是螢幕閱讀器都無法進入。',
      '開啟檢視器後，焦點會進入圖片列。一打開就能用方向鍵切換。圖片放大期間，在其捲動區域上的方向鍵用來捲動該區域，不會切換圖片。',
      '前後比較的分隔線，是疊在整張圖片上的滑桿。朗讀時會以「前 40%，後 60%」這樣的文字，說明兩邊各顯示了多少。',
      '在由右至左書寫的語言中，前後比較的「前」圖片會在右側。',
      '圖片務必傳入替代文字（alt）。一併傳入寬度與高度（width、height），載入前就會預留位置，載入時畫面不會跳動。',
    ],
  },
  codeCaption: '用法',
  code: "import { ImageCompare, ImageViewer, ImageZoom } from '@genelab/gassan';\n\n<ImageZoom src=\"/media/floor-plan.png\" alt=\"1 樓平面圖\" width={1600} height={1200} />\n\nconst [open, setOpen] = useState(false);\nconst [index, setIndex] = useState(0);\n\n<ImageViewer\n  open={open}\n  onOpenChange={setOpen}\n  label=\"商品照片\"\n  images={[\n    { src: '/media/front.jpg', alt: '正面', caption: '從正面拍攝', width: 1600, height: 1200 },\n    { src: '/media/side.jpg', alt: '側面', width: 1600, height: 1200 },\n  ]}\n  index={index}\n  onIndexChange={setIndex}\n/>\n\n<ImageCompare\n  label=\"調色\"\n  before={{ src: '/media/raw.jpg', alt: '調色前的照片' }}\n  after={{ src: '/media/graded.jpg', alt: '調色後的照片' }}\n/>",
  a11yCaption: '圖片元件的行為',
} satisfies typeof ja;
