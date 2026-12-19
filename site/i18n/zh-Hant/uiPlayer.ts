import type ja from '../ja/uiPlayer';

export default {
  lead: 'VideoPlayer 與 AudioPlayer 是播放影片與音訊的元件。不使用瀏覽器的 controls，播放、播放位置、音量、速度、字幕與全螢幕都以 gassan 的按鈕與滑桿繪製。外觀、名稱與鍵盤操作，在任何瀏覽器與語言下都相同。',
  video: {
    title: '影片',
    intro: '在 `src` 列出不同格式的候選來源，在 `tracks` 傳入字幕。控制列一直顯示在畫面下方，不會蓋住畫面。',
    exampleTitle: '有字幕的影片',
    exampleDescription: '可以從字幕按鈕選擇「日本語」「English」。切換到全螢幕時，控制列也會一起進入全螢幕。',
  },
  audio: {
    title: '音訊',
    intro: '音訊只有一列控制列。適合播放 Podcast 的單集或錄音。可以用 `playbackRates` 決定可選的速度。',
    exampleTitle: '卡片中的音訊',
    exampleDescription: '把可選的速度限定為 4 種。',
  },
  chapters: {
    title: '從外部操作',
    intro: '播放狀態不由元件保存，而是從 `video`、`audio` 元素讀取。因此即使用 `mediaRef` 直接操作元素，控制列的滑桿與時間也會跟著改變。章節清單、從上次的位置繼續播放、與逐字稿連動，都可以用 `mediaRef` 與 `onTimeUpdate` 做出來。',
    exampleTitle: '從章節選擇',
    exampleDescription: '按下章節的按鈕，就會移到該位置。隨著播放進行，目前章節的按鈕會跟著改變。',
  },
  keys: {
    title: '鍵盤操作',
    intro: '按鍵只在焦點位於播放器內時有效。在頁面的其他地方輸入文字，不會影響播放。',
    tableCaption: '播放器的鍵盤操作',
    head: { key: '按鍵', action: '動作' },
    rows: [
      { key: 'k / Space', action: '播放與暫停。焦點在按鈕上時，Space 會按下該按鈕' },
      { key: '← / →', action: '倒轉、快轉 5 秒' },
      { key: '↑ / ↓', action: '調高、調低音量。在播放位置滑桿上時，則移動位置' },
      { key: 'm', action: '靜音與取消靜音' },
      { key: 'f', action: '全螢幕與結束全螢幕（僅限影片）' },
      { key: 'Home / End', action: '在播放位置滑桿上時，移到開頭、結尾' },
      { key: 'Tab', action: '依照與外觀相同的順序，在控制列的控制項之間移動' },
    ],
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '控制列一直顯示在畫面下方。疊在畫面上、過一會兒就消失的控制列，不把指標移上去就找不到，會蓋住字幕，而且對有些人來說，消失前的時間不夠用。',
      '不提供自動播放與循環播放。播放一律由使用者的操作開始。',
      '播放位置滑桿會以文字朗讀位置與長度（「1 分 23 秒，共 4 分 56 秒」）。畫面上顯示的時間，則不會被朗讀。',
      '「沒有聲音」以單一狀態呈現。不論是靜音還是音量為 0，靜音按鈕都會呈現按下的狀態，音量滑桿指向 0。',
      '字幕只載入要顯示的那一軌。只有 1 軌時是切換顯示與否的按鈕，2 軌以上時則變成從「關閉」與各語言中選擇的選單。',
      '全螢幕是把整個播放器放到全螢幕，所以控制列與選單可以照常使用。在 iPhone 這類不支援元素全螢幕的環境，則交給作業系統的影片全螢幕。',
      '等待後續內容期間顯示「處理中」的標示，無法載入時則顯示文字。兩者都會被朗讀。',
      '在由右至左書寫的語言中，控制列也不會左右翻轉。播放的操作與播放位置依循的是時間的方向，而不是文字的方向。',
      '在狹窄的容器與觸控裝置上，不顯示音量滑桿。靜音按鈕仍會保留，音量可以用裝置的按鍵調整。',
    ],
  },
  codeCaption: '用法',
  code: "import { AudioPlayer, VideoPlayer } from '@genelab/gassan';\n\n<VideoPlayer\n  label=\"產品介紹\"\n  poster=\"/media/intro.jpg\"\n  src={[\n    { src: '/media/intro.webm', type: 'video/webm' },\n    { src: '/media/intro.mp4', type: 'video/mp4' },\n  ]}\n  tracks={[\n    { src: '/media/intro.ja.vtt', srcLang: 'ja', label: '日本語', default: true },\n    { src: '/media/intro.en.vtt', srcLang: 'en', label: 'English' },\n  ]}\n/>\n\n<AudioPlayer label=\"第 12 集節目\" src=\"/media/episode-12.mp3\" />",
  a11yCaption: '播放器的行為',
} satisfies typeof ja;
