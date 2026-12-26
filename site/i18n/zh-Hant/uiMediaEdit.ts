import type ja from '../ja/uiMediaEdit';

export default {
  lead: '用於音訊與影片編輯畫面的元件。包含波形與範圍的選取、多軌道的時間軸與標記、混音器與電平表，以及字幕編輯。元件不會播放聲音，也不會播放影像。只會接收時間、排列與數值來繪製，並通知移動後的結果。播放、剪出與儲存，都由使用端負責。',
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
  timeline: {
    title: '時間軸',
    intro: '`MediaTimeline` 是在多條軌道上排列片段的編輯區域。可以抓住片段移動、移到另一條軌道、拖曳兩端改變長度、在播放位置分割、放大與縮小，以及移動播放位置。元件不會改寫 `tracks`。移動後的結果以 `onClipChange` 通知，分割的位置以 `onClipSplit` 通知，由使用端重新擺放。',
    exampleTitle: '移動片段，再切開',
    exampleDescription: '拖曳片段時，放置的位置會以虛線框顯示。選取後兩端會出現把手，可以改變長度。按下刻度列，播放位置就會移到該處，再按「在播放位置分割」，就會把選取的片段在該處分成 2 段。',
    notes: [
      '能做的事取決於傳入的內容。傳入 `onSelect` 後片段會變成按鈕，傳入 `onClipChange` 後可以移動，傳入 `onClipSplit` 後會出現分割的按鈕，傳入 `onSeek` 後刻度列會變成播放位置的滑桿。全都不傳入時，只供顯示。',
      '同一條軌道的片段不會重疊。拖曳到的位置已被占用時，會靠到最近的空位。任何空位都放不下的軌道，不會移過去。',
      '不只依賴拖曳操作。雖然也能用按鍵移動，但要對準精細的數值很費工，所以要在使用端附上以數值變更所選片段的起點與長度的欄位（如上方的範例）。傳入 `onClipChange` 而不傳入 `onSelect` 時，開發環境會出現警告。',
      '兩端的把手在拖曳期間只改變外觀，放開時才通知 1 次（`kind` 為 `start` 或 `end`）。會在相鄰的片段與整體的端點停住，也不會短於 1 個步進值。',
      '加上 `locked` 的軌道與片段可以選取，但無法移動、無法分割。其他片段也無法移入已鎖定的軌道。',
      '對軌道加上 `group` 後，片段只能在同一群組的軌道之間移動（不讓影像的片段落到聲音的軌道上）。不論是拖曳，還是按 Alt + ↑ / ↓，都會跳過其他群組的軌道。省略 `group` 的軌道，彼此屬於同一群組。',
      '對片段加上 `trimLimit` 後，兩端最多只能延伸到該長度（`start` 是起點那一端往前、`end` 是終點那一端往後，還能再延伸幾秒）。用於不能比素材更長的片段。把手會停在限制內側的步進值上。縮短則不會阻止。',
      '對片段加上 `peaks`（音訊的峰值。0〜1）後，會在名稱的下方畫出波形。這只是裝飾，所以不會朗讀出來。峰值會對應到片段目前的長度。拖曳其中一端的期間，峰值會固定在時間上（縮短的部分會隱藏，延伸的部分會留白），拖曳結束後，由使用端重新傳入新長度的峰值。`VideoEditorPage` 會從素材的峰值（`media` 的 `peaks`）中，自行剪出片段所使用的部分。',
      '傳入 `onClipRemove` 後會出現「刪除片段」的按鈕，並通知要刪除所選的片段（在片段上按 Delete / Backspace 也一樣）。片段消失後，會朗讀名稱，並把焦點移到同一條軌道上相鄰的片段。元件沒有復原的途徑，所以要由使用端準備。',
      '觸控時，要先長按片段（0.3 秒）再拖曳。立刻移動手指，顯示區域會橫向捲動。拖曳途中按下 Esc 即可取消。',
      '縮放比例（`zoom`）是每秒的 px 數。預設為 40，每按一次按鈕就變成 2 倍或一半（`minZoom` 預設為 5，`maxZoom` 為 320）。即使放大，顯示區域正中央的時間也不會移動。顯示區域不會追著播放位置自行移動。',
      '步進值（`step`）預設為 0.1 秒。移動、改變長度、播放位置，全都會對齊這個步進值。軌道的高度是 `--g-media-timeline-track-size`（預設 3rem）。片段的顏色，可在 `color` 傳入 CSS 的顏色來變更。',
      '時間的方向不依循文字的方向，所以在由右至左書寫的語言中，左邊也是起點。',
    ],
  },
  markers: {
    title: '標記',
    intro: '對 `MediaTimeline` 傳入 `markers` 後，刻度列的下方會出現標記列。用來放置章節的開頭、要修改的地方、節拍的位置這類時間上的記號。標籤的左端就是該時間，線會一直延伸到軌道的底部。元件不會改寫 `markers`。移動後的結果以 `onMarkerChange` 通知，新增的位置以 `onMarkerAdd` 通知，由使用端重新建立序列。',
    exampleTitle: '新增標記，再移動',
    exampleDescription: '按「新增標記」，就會在播放位置加上標記。拖曳標籤會改變時間，按下後播放位置會移到該處，並開啟修改名稱與時間的欄位。',
    notes: [
      '能做的事取決於傳入的內容。傳入 `onMarkerSelect` 後標記會變成按鈕，傳入 `onMarkerChange` 後可以移動，傳入 `onMarkerAdd` 後會出現「新增標記」的按鈕。只傳入 `markers` 時，只供顯示。',
      '按下時要做什麼，由使用端決定。元件只會通知按下的是哪一個標記（可以用來移動播放位置、開啟修改名稱的欄位，或是刪除）。',
      '移動的方式是抓住拖曳，或按 Alt + ← / →。拖曳期間只有標籤與線會移動，放開時才通知 1 次。不會超出整體的長度。可以越過其他標記，也可以放在同一個時間。',
      '不只依賴拖曳操作。要在使用端附上以數值變更所按標記的時間的欄位（如上方的範例）。傳入 `onMarkerChange` 而不傳入 `onMarkerSelect` 時，開發環境會出現警告。',
      '「新增標記」會把播放位置（`currentTime`）的秒數對齊步進值後通知。未傳入播放位置的期間，無法按下。名稱與 `id` 由使用端指定。',
      '標籤會在下一個標記之前截斷，以「…」表示（不讓標籤重疊而遮住名稱）。不會小於可按下的大小（24px）。緊鄰結尾的標記，標籤會改放到線的左側。',
      '顏色可在 `color` 傳入 CSS 的顏色來變更。不要只靠顏色區分種類（也要寫在名稱裡）。',
      '即使對 `markers` 傳入空的序列，標記列還是會出現（看得到接下來要加在哪裡）。不想顯示標記列時，就不要傳入 `markers`。',
    ],
  },
  mixer: {
    title: '混音器',
    intro: '`Mixer` 會把聲道橫向排列，讓每個聲道各自擁有音量（縱向的推桿）、左右的位置（聲像）、靜音、獨奏與電平表。元件不會播放聲音，也不保存數值。變更後的聲道序列以 `onChannelsChange` 通知，由使用端更新 `channels`，再套用到聲音上。',
    exampleTitle: '混合 3 個聲音',
    exampleDescription: '按下「播放聲音」後，會以 Web Audio 播放 3 個聲音，電平表也會跟著動。用推桿決定音量，用聲像決定左右，用靜音與獨奏決定要播放的聲道。「整體」是混合之後的音量。',
    notes: [
      '只會出現有傳入值的操作。傳入 `pan` 的聲道會出現聲像的把手，傳入 `muted`、`solo` 的聲道會出現各自的按鈕，傳入 `level` 的聲道會出現電平表。未按下時的 `muted`、`solo` 要傳入 `false`（省略的話，按鈕不會出現）。也可以像整體的音量那樣，做出只有音量的聲道。',
      '音量是 0〜1（與 `HTMLMediaElement.volume`、`GainNode.gain` 方向相同），聲像是 -1（左）〜 1（右）（與 `StereoPannerNode.pan` 相同）。超出範圍的值，會收進範圍內再繪製。',
      '考慮靜音與獨奏之後的音量，由 `mixerGain(channel, channels)` 回傳。靜音時為 0。只要有任何一個聲道獨奏，非獨奏的聲道就是 0。獨奏不限於 1 個。未傳入 `solo` 的聲道，不會因為其他聲道的獨奏而靜默。',
      '沒有發出聲音的聲道（已靜音，或因其他聲道的獨奏而靜默），推桿的顏色會變淡。',
      '電平表接收目前的振幅（0〜1），以 dB（-60〜0）的刻度繪製。傳入 2 個值時，會是左右 2 條。1 以上即為削波，長條的顏色會改變，並朗讀為「削波」。元件不會量測聲音，所以振幅由使用端傳入（例如 Web Audio 的 `AnalyserNode`）。',
      '只使用電平表時，用 `LevelMeter`（錄音的輸入、語音朗讀的音量大小）。預設為橫向，以 `orientation="vertical"` 變成縱向。',
      '推桿是 `Modal.Slider` 的 `orientation="vertical"`。在混音器之外，也能當作縱向的滑桿使用（下方是最小值）。',
      '聲道在容器內放不下時，會橫向捲動。聲道的寬度是 5.5rem。名稱放不下時，以省略符號截斷（朗讀時是完整的名稱）。',
      '聲像不論文字的方向為何，左邊就是左。',
    ],
  },
  captions: {
    title: '字幕編輯',
    intro: '`CaptionEditor` 以清單修改帶有時間的字幕列（開始、結束、內文）。用於修訂逐字稿或影片生成所產出的字幕。元件不保存數值。變更後的序列以 `onCuesChange` 通知，由使用端更新 `cues`。',
    exampleTitle: '修改字幕',
    exampleDescription: '修改時間與內文後，下方的 WebVTT 會即時跟著改變。移動播放位置的滑桿，該時間正在顯示的那一列就會加上標記。',
    notes: [
      '時間的欄位以「1:23.4」的形式顯示。輸入的文字會在移開焦點或按下 Enter 時讀取（也接受「83.4」「0:01:23.4」）。無法解讀時，會恢復成原本的值。↑ 與 ↓ 會移動 1 個步進值（`step`，預設 0.1 秒）。',
      '結束不晚於開始的列，會顯示錯誤訊息。與上一列重疊的列，只會顯示提示（重疊的字幕在格式上是可以寫的）。這兩種情況，元件都不會修正數值。修正的是人。',
      '各列依傳入的順序繪製。不依時間排序（以免在輸入開始時間的途中，列跟著移動）。需要排序時，由使用端把 `cues` 排序後再傳入。',
      '傳入 `currentTime` 後，該時間正在顯示的列會加上標記（底色與邊框的顏色會改變，編號變粗）。「新增字幕」會在該位置、符合時間順序之處建立 2 秒的列。不傳入時，則建立在最後一列的後面。',
      '傳入 `onSeek` 後，各列會出現「跳到此處」。會收到該列的開始時間，把它寫入影片的 `currentTime`。',
      '傳入 `duration` 後，時間會收進這個範圍內。',
      '新增後焦點會移到新列的內文，刪除後則移到下一列的內文。新增與刪除都會朗讀。',
      '與檔案之間的轉換，使用 `parseCaptions(text)` 與 `formatCaptions(cues, format)`。讀取時會分辨 WebVTT 與 SRT。寫出時預設為 WebVTT（傳入 `\'srt\'` 則為 SRT），依開始時間由早到晚排列，內文為空的列不會寫出。',
      '寫出的 WebVTT 可以傳給 `VideoPlayer` 的 `tracks`（`URL.createObjectURL(new Blob([vtt], { type: \'text/vtt\' }))`）。',
      '在較窄的容器中，2 個時間欄位排成一排，內文與按鈕放在其下方。',
    ],
  },
  keys: {
    timelineIntro: '時間軸按 Tab 會依「工具列 → 播放位置 → 標記 → 片段」的順序移動（工具列內以 ← → 移動）。標記依時間順序排列。片段從上方的軌道開始，依時間順序排列。所選片段的正後方，接著是兩端的把手。',
    mixerIntro: '混音器按 Tab 會在每個聲道內依「聲像 → 音量 → 靜音 → 獨奏」的順序移動。把手按 → 與 ↑ 會增加 1 個步進值，按 ← 與 ↓ 則減少（Page Up / Page Down 大幅增減，Home / End 移到端點）。按鈕以 Enter 或 Space 切換。',
    timelineCaption: '時間軸的鍵盤操作',
    timelineRows: [
      { key: 'Enter / Space', action: '選取片段 / 取消選取（在標記上，則通知已按下）' },
      { key: 'Alt + ← / →', action: '把片段或標記移動 1 個步進值（片段碰到相鄰的片段時，會跳過去）' },
      { key: 'Alt + ↑ / ↓', action: '移到上方 / 下方軌道（同一群組）中最近的空位' },
      { key: 'Delete / Backspace', action: '刪除焦點所在的片段（傳入 `onClipRemove` 時）' },
      { key: '← / →', action: '把兩端的把手與播放位置移動 1 個步進值（與波形相同）' },
      { key: 'Esc', action: '在拖曳途中取消' },
    ],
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
      { part: 'MediaTimeline', when: '在多條軌道上排列素材，編排順序與長度的地方（影片編輯、音訊疊錄、字幕配置）' },
      { part: 'Mixer', when: '決定多個聲音的音量與左右的地方（影片的聲音調整、音樂製作、直播的聲音）' },
      { part: 'LevelMeter', when: '顯示目前聲音大小的地方（錄音的輸入、麥克風的確認）' },
      { part: 'CaptionEditor', when: '修改帶有時間的字幕列的地方（修訂逐字稿、製作影片字幕）' },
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
  timelineCodeCaption: '時間軸的用法',
  timelineCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="介紹影片"
  tracks={tracks} // [{ id, title, clips: [{ id, title, start, duration }] }]（秒）
  duration={30}
  currentTime={time}
  onSeek={setTime}
  selectedId={selectedId}
  onSelect={setSelectedId}
  // 元件不會改寫 tracks。收到通知後，由使用端重新擺放
  onClipChange={({ clip, trackId, start, duration }) => moveClip(clip.id, trackId, start, duration)}
  onClipSplit={({ clip, trackId, at }) => splitClip(clip.id, trackId, at)}
  onClipRemove={({ clip }) => removeClip(clip.id)}
/>`,
  markersCodeCaption: '標記的用法',
  markersCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="介紹影片"
  tracks={tracks}
  duration={30}
  currentTime={time}
  onSeek={setTime}
  markers={markers} // [{ id, time, title }]（秒）
  onMarkerSelect={(marker) => setTime(marker.time)}
  // 元件不會改寫 markers。收到通知後，由使用端重新建立
  onMarkerChange={({ marker, time }) => moveMarker(marker.id, time)}
  onMarkerAdd={(time) => addMarker(time)} // 播放位置的秒數
/>`,
  mixerCodeCaption: '混音器的用法',
  mixerCode: `import { Mixer, mixerGain } from '@genelab/gassan';

<Mixer
  label="混音器"
  channels={channels} // [{ id, title, volume, pan, muted, solo, level }]
  onChannelsChange={setChannels} // 會收到變更後的序列
/>

// 套用到聲音上（Web Audio 的例子）
for (const channel of channels) {
  nodes[channel.id].gain.gain.value = mixerGain(channel, channels); // 考慮靜音與獨奏之後的音量
  nodes[channel.id].pan.pan.value = channel.pan ?? 0;
}`,
  captionsCodeCaption: '字幕編輯的用法',
  captionsCode: `import { CaptionEditor, formatCaptions, parseCaptions } from '@genelab/gassan';

// 把轉錄的結果（WebVTT 或 SRT）轉成字幕列的序列
const [cues, setCues] = useState(() => parseCaptions(transcript));

<CaptionEditor
  label="字幕"
  cues={cues}
  onCuesChange={setCues} // 會收到變更後的序列
  duration={video.duration}
  currentTime={time} // 這個時間正在顯示的列會加上標記
  onSeek={(at) => (video.currentTime = at)}
/>

// 儲存時
const vtt = formatCaptions(cues); // 傳入 'srt' 則為 SRT`,
  a11yCaption: '波形、時間軸、混音器與字幕編輯的行為',
} satisfies typeof ja;
