import type ja from '../ja/uiMediaEdit';

export default {
  lead: '用於音訊與影片編輯畫面的元件。包含波形，以及範圍的選取。元件不會播放聲音。只會接收峰值序列與時間來繪製，並通知移動後的位置與範圍。播放、剪出片段與儲存，都由使用端負責。',
  waveform: {
    title: '波形',
    intro: '`Waveform` 會把音訊的峰值（`peaks`）畫成長條，並在上面疊上播放位置與選取範圍。傳入 `onSeek` 後，整個波形會變成播放位置的滑桿，傳入 `selection`、`defaultSelection`、`onSelectionChange` 其中任何一個後，會出現選取範圍的 2 個把手。',
    exampleTitle: '選取範圍後播放',
    exampleDescription: '按下波形，播放位置就會移到該處。用兩端的把手改變選取範圍，再按「播放選取範圍」，就只播放這段之間的聲音。',
    notes: [
      '播放位置（`currentTime`）由使用端傳入。`audio` 元素的 `timeupdate` 每秒只會觸發幾次，所以要讓線條平順地移動時，只在播放期間用 `requestAnimationFrame` 讀取位置。',
      '不傳入 `onSeek`、只傳入 `currentTime` 時，只顯示位置（無法移動）。播放位置與選取範圍都無法移動時，整體是一張圖（`role="img"`）。',
      '波形下方的時間（「0:03.0 – 0:09.0」）只供眼睛觀看。朗讀時，由把手說出自己的時間（「選取範圍起點，3 秒」）。',
      '起點的把手不會超過終點，終點的把手也不會移到起點之前。2 個把手重疊在同一位置時，在前半段抓到的是終點的把手，在後半段抓到的是起點的把手（即使在兩端重疊，也抓得到還能移動的那一個）。',
      '步進值（`step`）預設為 0.1 秒。傳入整數時，時間的標示就不帶小數。要配合影片的影格時，傳入 1 影格的秒數（每秒 30 影格的話是 `1 / 30`）。',
      '峰值的數量不必配合顯示的寬度（會把格子拉伸到繪製區域的寬度來繪製）。以 200〜1000 個左右為參考。',
      '高度是 `--g-waveform-block-size`（預設 6rem）。時間的方向不依循文字的方向，所以在由右至左書寫的語言中，左邊也是起點。',
    ],
  },
  peaks: {
    title: '產生峰值',
    intro: '`readAudioPeaks` 接收音訊的檔案（`Blob`）或內容（`ArrayBuffer`），回傳峰值序列與長度。會把整段分成 `count` 個區段（預設 512），每個區段取所有聲道中最大的振幅。',
    notes: [
      '解碼音訊的是瀏覽器（Web Audio）。解碼後的聲音會以未壓縮的形式整段載入記憶體（44.1 kHz 的立體聲 1 小時，大約 1.3 GB）。較長音訊的峰值，請在伺服器產生，只傳入數值序列。',
      '大小不做正規化。安靜的錄音會維持低矮的峰值顯示。想讓峰值撐滿整個繪製區域時，先把全部的值除以最大的峰值再傳入。',
      '遇到瀏覽器無法解碼的格式或損壞的檔案時，會 reject。等待期間與失敗時的呈現方式，由使用端決定。',
    ],
  },
  keys: {
    title: '鍵盤',
    intro: '播放位置與選取範圍的 2 個把手，全都是瀏覽器的滑桿。按 Tab 會依「播放位置 → 選取範圍起點 → 選取範圍終點」的順序移動。',
    tableCaption: '波形的鍵盤操作',
    head: { key: '按鍵', action: '動作' },
    rows: [
      { key: '← / →', action: '後退 / 前進 1 個步進值（↓ / ↑ 也相同）' },
      { key: 'Page Down / Page Up', action: '大幅後退 / 前進（幅度由瀏覽器決定）' },
      { key: 'Home / End', action: '移到開頭 / 結尾（選取範圍的把手不會超過另一個把手）' },
    ],
  },
  choose: {
    title: '該用哪一個',
    tableCaption: '處理時間或範圍的元件的選用方式',
    head: { part: '元件', when: '適用場合' },
    rows: [
      { part: 'Waveform', when: '一邊看聲音的形狀，一邊尋找位置、剪出範圍的地方（音訊編輯、核對逐字稿、擷取片段）' },
      { part: 'AudioPlayer', when: '只需要聆聽音訊的地方（播放、音量到速度，一應俱全）' },
      { part: 'RangeSlider', when: '不需要聲音的形狀，選擇數值範圍的地方（價格、年齡）' },
    ],
  },
  codeCaption: '用法',
  code: `import { Waveform, readAudioPeaks } from '@genelab/gassan';

const { peaks, duration } = await readAudioPeaks(file); // file 是所選的音訊檔案

<Waveform
  label="訪談的音訊"
  peaks={peaks}
  duration={duration}
  currentTime={time}
  onSeek={(next) => { audio.currentTime = next; setTime(next); }}
  selection={selection} // [起點, 終點]（秒）
  onSelectionChange={setSelection}
/>`,
  a11yCaption: '波形的行為',
} satisfies typeof ja;
