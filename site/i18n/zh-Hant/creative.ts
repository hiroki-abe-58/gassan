import type ja from '../ja/creative';

export default {
  lead: '創作工具的頁面。照片編輯是把裁切、色彩調整與濾鏡套用到 1 張照片上，再儲存。這是把元件（`ImageCropper`、`ImageAdjustPanel`、`ImageFilterPicker`、`ImagePreview`、`ImageHistogram`）以頁籤與歷史紀錄整合起來的頁面。圖片生成是把提示詞與設定的表單、佇列、結果清單整合起來的頁面。重繪是在圖片上塗抹範圍，只讓那個地方重新繪製，再比較前後的頁面（這兩個頁面的生成本身，都由使用端呼叫）。影片編輯是把預覽、素材與字幕的面板、時間軸（`MediaTimeline`）、字幕編輯（`CaptionEditor`）以 1 個值與歷史紀錄整合起來的頁面（影片的合成與匯出，由使用端進行）。音訊編輯是把時間軸、混音器（`Mixer`）、素材清單，同樣以 1 個值與歷史紀錄整合起來的頁面（聲音的播放與匯出，由使用端進行）。這些頁面都放在應用程式外框（`AppShell`）之中。',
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
      '圖層（`LayerPanel`）沒有放進這個頁面。處理疊合圖片的畫面，請組合元件來製作。塗抹重繪範圍的畫面，在下方的「重繪」。',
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
      '塗抹重繪範圍（`MaskPainter`）與前後比較（`ImageCompare`），沒有放進這個頁面。它們在下方的「重繪」。',
    ],
  },
  inpaint: {
    title: '重繪',
    intro:
      '`InpaintPage` 是重繪圖片局部（inpainting）的頁面。在圖片上塗抹範圍、寫下提示詞並按下「重繪」後，會把值（`InpaintRequest`：提示詞與塗抹的範圍）傳給 `onGenerate`。頁面不負責生成。由使用端呼叫自己的 API，再用 `result` 傳入重繪後的圖片，畫面就會換成前後比較，可以選擇採用，或是返回修改。範例不會真的生成。只會把塗抹的地方換成另一張圖片。',
    code: `import { useState } from 'react';
import { InpaintPage, renderMask, type InpaintResult } from '@genelab/gassan';

const [result, setResult] = useState<InpaintResult | null>(null);

<InpaintPage
  title="重繪局部"
  src={photo.url}
  alt={photo.alt}
  width={photo.width} // 圖片的像素數
  height={photo.height}
  onGenerate={async ({ prompt, strokes }) => {
    // API 需要遮罩圖片時，把塗抹的範圍轉成圖片（塗抹的地方是白色，其餘是黑色）
    const mask = await renderMask(strokes, { width: photo.width, height: photo.height });
    const redrawn = await api.inpaint(photo.id, { prompt, mask });
    if (!redrawn.ok) return { error: redrawn.message };
    setResult({ src: redrawn.url, alt: redrawn.alt });
  }}
  result={result}
  onAccept={async () => {
    await api.replace(photo.id, result?.src);
    navigate('/photos');
  }}
  onDiscard={() => setResult(null)} // 塗抹的範圍與提示詞會保留
/>`,
  },
  inpaintBehavior: {
    title: '重繪在設計上的考量',
    body: [
      '由上而下是塗抹區域、指示的表單。容器較寬時，表單會排到圖片的旁邊。DOM 的順序在任何寬度下都相同。',
      '範圍用 `MaskPainter` 塗抹（筆刷、橡皮擦、粗細、復原、重做。也可以用按鍵塗抹）。頁面只以值保存塗抹的筆畫（`MaskStroke[]`），不產生像素。需要遮罩圖片時，在 `onGenerate` 之中傳給 `renderMask`。接收端的規定（黑白、透明、反轉），在那裡配合。',
      '沒有塗抹範圍（只有橡皮擦的筆畫也一樣），或是提示詞是空的時，不會送出。會把焦點移到缺少的那一項（兩項都缺時，移到排在前面的塗抹區域），並顯示原因。不會在嘗試送出之前就先指責。也可以用 ⌘ / Ctrl + Enter 送出。',
      '提示詞預設為必填。像是只要消除塗抹的地方那樣，只靠範圍就足夠時，設為 `promptRequired={false}`。',
      '`onGenerate` 可以等到完成才返回。返回之前，按鈕會顯示為處理中，並讓範圍無法塗抹（避免送出的範圍與畫面上看到的範圍不一致）。回傳 `error` 時，會把原因顯示在表單的上方。範圍與提示詞會保留。',
      '用 `result` 傳入重繪後的圖片後，會顯示前後比較（`ImageCompare`），取代塗抹區域與表單。比較的形狀由圖片的像素數（`width`、`height`）決定，大小與塗抹區域相同。即使區域切換，圖片的位置與大小也不會改變。',
      '區域切換後，按下的按鈕會消失。換成比較時，把焦點移到標題；回到塗抹區域時，把焦點移到提示詞。',
      '「返回修改」只會呼叫 `onDiscard`。移除 `result` 的是使用端，移除後，會保留塗抹的範圍與提示詞，回到塗抹區域。可以把範圍稍微擴大，再重繪一次。這個用語與塗抹元件的「重做」（恢復已取消的筆畫）有所區分。',
      '「使用這張圖片」會呼叫 `onAccept`。儲存之後要前往哪裡、要不要顯示通知，由使用端決定（頁面不會移動）。回傳 `error` 時，會把原因顯示在比較的上方。',
    ],
  },
  video: {
    title: '影片編輯',
    intro:
      '`VideoEditorPage` 以值（`VideoProject`：軌道與片段、字幕、標記）保存影片的編輯內容。頁面不會合成影片。值是一張「哪個素材的哪裡到哪裡、在什麼時候出現」的表，儲存時會傳給 `onSave`，由使用端依這張表匯出影片。預覽會直接播放 `src` 的影片，並把編輯中的字幕疊在上面。在範例中，可以試試移動、切開、新增片段，修改字幕與標記，以及復原與重做（即使儲存，也不會送到任何地方）。',
    code: `import { VideoEditorPage, formatCaptions, parseCaptions } from '@genelab/gassan';

<VideoEditorPage
  title="介紹影片"
  src={project.previewUrl} // 預覽時播放的影片（原始影片，或暫時合成的影片）
  duration={project.duration} // 時間軸的整體長度（秒）
  media={[
    { id: 'footage', title: '拍攝的影像', duration: 96, group: 'video' },
    { id: 'song', title: '樂曲', duration: 180, group: 'audio' },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'video',
        title: '影像',
        group: 'video',
        // 從素材的第 12 秒開始，使用 5 秒的長度
        clips: [{ id: 'opening', title: '片頭', start: 0, duration: 5, mediaId: 'footage', offset: 12 }],
      },
      { id: 'music', title: '音樂', group: 'audio', clips: [] },
    ],
    captions: parseCaptions(project.vtt), // 從字幕檔案讀取
    markers: [{ id: 'marker-1', time: 5, title: '正片' }],
  }}
  onSave={async ({ tracks, captions, markers }) => {
    // 保留值。匯出成影片的是使用端（把這張表傳給匯出的處理）
    await api.saveProject(project.id, { tracks, markers, vtt: formatCaptions(captions) });
  }}
/>`,
  },
  videoBehavior: {
    title: '影片編輯在設計上的考量',
    body: [
      '由上而下是預覽，以及素材與字幕的面板。它們的下方是時間軸，以及修改所選項目的地方。容器較寬時，面板會排到預覽的旁邊，高度配合預覽（面板內以自行繪製的捲軸捲動）。DOM 的順序在任何寬度下都相同。',
      '時間軸是 `MediaTimeline`。片段可以用拖曳或 Alt + 方向鍵移動，選取後可以用兩端的把手改變長度。也可以使用「在播放位置分割」與「刪除片段」（Delete / Backspace）。對軌道加上群組（`group`）後，影像的片段無法移到聲音的軌道。',
      '片段可以帶有素材的 id（`mediaId`）與入點（`offset`）。拖曳起點那一端時，入點也會移動相同的量；分割後的後半段，會帶有往後推進的入點。已知素材（`media`）的片段，無法延伸到素材之外（把手會停在那裡）。對素材傳入音訊的峰值（`peaks`。可以用 `readAudioPeaks` 產生）後，會在片段裡畫出所使用部分的波形。',
      '素材清單的「新增」，會把片段新增到同一群組的軌道上、離播放位置最近的空位，並選取它。任何地方都沒有可放置的空位時，會把原因顯示在頁面的上方。不傳入 `media` 時，清單與頁籤都不會顯示。',
      '字幕也會成為時間軸最上方的軌道。移動字幕的片段、拖曳兩端、分割或刪除後，字幕列（`CaptionCue`）會跟著改變。文字在字幕的頁籤（`CaptionEditor`）修改，或是選取片段後在下方的欄位修改。與字幕檔案之間，用 `parseCaptions` 與 `formatCaptions` 來回轉換。',
      '預覽的字幕會寫入 video 的文字軌。全螢幕時也會顯示，外觀依循使用者的字幕設定。沒有文字的列，以及時間顛倒的列，不會顯示。',
      '標記用時間軸的「新增標記」加在播放位置。按下標記後，播放位置會移到該處，並可以在下方的欄位修改名稱與時間。刪除也是從那裡進行。刪除後，會把焦點移到欄位的外框（不讓焦點隨著消失的按鈕一起遺失）。',
      '復原與重做是標題旁邊的按鈕。用按鍵每次 1 個步進值連續移動的部分、在同一個欄位連續輸入的部分，會 1 次復原。拖曳移動的部分、分割、刪除、新增，則是每次復原 1 步。復原了、重做了，都會朗讀出來。',
      '播放位置可以從預覽、時間軸、字幕列的「跳到此處」、標記的任何一處移動，每一處都會顯示相同的位置。播放期間，會配合影片的進度（每秒數次）移動。',
      '儲存時，在按鈕處理的期間會顯示為處理中，讓它無法重複按下。`onSave` 回傳 `error`，或是失敗時，會把原因顯示在頁面的上方，編輯內容原樣保留。儲存之後要前往哪裡、要不要顯示通知，由使用端決定（頁面不會移動）。',
      '這個頁面不會合成影片。想在預覽中確認轉場效果、音量、疊合時，請在使用端製作暫時的影片，再傳給 `src`。調整聲音平衡的畫面，在下方的「音訊編輯」。',
    ],
  },
  audio: {
    title: '音訊編輯',
    intro:
      '`AudioEditorPage` 以值（`AudioProject`：軌道與片段、各軌道的音量與聲像、靜音、獨奏、整體的音量、標記）保存音訊的編輯內容。頁面不會播放聲音。值是一張「哪個素材的哪裡到哪裡、在什麼時候、以多大的音量播放」的表，每次改變時以 `onValueChange` 通知，儲存時會傳給 `onSave`。播放與匯出的是使用端（Web Audio 等），再由使用端把播放位置、是否正在播放、目前的聲音大小重新傳給頁面。範例不會播放聲音。按下播放後，播放位置會往前進，電平表會配合波形的高度擺動。',
    code: `import { useState } from 'react';
import { AudioEditorPage, mixerGain, readAudioPeaks, type AudioProject } from '@genelab/gassan';

// 波形在載入素材時先產生好（也可以在伺服器產生後再傳入）
const { peaks, duration } = await readAudioPeaks(voiceFile, { count: 600 });

const [time, setTime] = useState(0);
const [playing, setPlaying] = useState(false);

<AudioEditorPage
  title="節目的音訊"
  duration={project.duration} // 時間軸的整體長度（秒）
  media={[
    { id: 'voice', title: '旁白', duration, peaks },
    { id: 'song', title: '樂曲', duration: 180, peaks: songPeaks },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'voice',
        title: '旁白',
        volume: 0.9,
        pan: 0,
        muted: false,
        solo: false,
        // 從素材的第 3 秒開始，使用 6 秒的長度
        clips: [{ id: 'intro', title: '前半段', start: 2, duration: 6, mediaId: 'voice', offset: 3 }],
      },
      { id: 'music', title: '音樂', volume: 0.5, pan: 0, muted: false, solo: false, clips: [] },
    ],
    markers: [{ id: 'marker-1', time: 12, title: '後半段' }],
    volume: 0.8, // 整體的音量
  }}
  onValueChange={(next: AudioProject) => {
    // 套用到正在播放的聲音上。靜音與獨奏由 mixerGain 併入音量
    for (const track of next.tracks) engine.setGain(track.id, mixerGain(track, next.tracks), track.pan);
    engine.setMasterGain(next.volume);
    engine.setClips(next.tracks);
  }}
  currentTime={time} // 播放期間，由使用端推進
  onSeek={(to) => {
    engine.seek(to);
    setTime(to);
  }}
  playing={playing}
  onPlayingChange={(next) => {
    if (next) engine.play(setTime); // 每次前進時，由它通知位置
    else engine.pause();
    setPlaying(next);
  }}
  levels={meters} // { tracks: { voice: 0.4, music: 0.2 }, master: [0.5, 0.45] }
  onSave={async (value) => {
    await api.saveProject(project.id, value); // 保留值。匯出成音訊的是使用端
  }}
/>`,
  },
  audioBehavior: {
    title: '音訊編輯在設計上的考量',
    body: [
      '由上而下是播放控制、時間軸、混音器、素材清單、修改所選項目的地方。容器較寬時，素材清單與修改所選項目的地方會排到混音器的旁邊。DOM 的順序在任何寬度下都相同。',
      '時間軸是 `MediaTimeline`。片段的移動方式、兩端的拖曳方式、分割、刪除與標記，都和影片編輯相同（重新建立值的機制與歷史紀錄，用的也是同一套）。片段可以帶有素材的 id（`mediaId`）與入點（`offset`），已知素材（`media`）的片段，無法延伸到素材之外。',
      '對素材傳入音訊的峰值（`peaks`。可以用 `readAudioPeaks` 產生）後，會在片段裡畫出所使用部分的波形。切開、拖曳兩端、新增之後，也會是該片段所在部分的波形。波形只是裝飾，不會朗讀出來（片段的名稱與時間會朗讀）。',
      '混音器是 `Mixer`。每條軌道各自擁有聲像、音量、靜音與獨奏，最後排著整體音量的聲道（整體不顯示聲像、靜音與獨奏，也不會因為其他軌道的獨奏而靜默）。值可以直接傳給 `mixerGain`（靜音時為 0；只要有任何一條軌道獨奏，非獨奏的軌道就是 0）。',
      '電平表只顯示在傳入 `levels` 的軌道與整體上。頁面不會量測聲音。由使用端從正在播放的聲音量測後傳入（傳入 2 個值時，是左右）。',
      '播放控制（播放、暫停、回到開頭）只在傳入 `onPlayingChange` 時顯示。是否正在播放與播放位置，頁面都依傳入的值繪製（省略 `currentTime` 時，只有播放位置由頁面保存）。用刻度列、標記或「回到開頭」移動位置時，會以 `onSeek` 通知。',
      '素材清單的「新增」，會把片段新增到同一群組的軌道上、離播放位置最近的空位，並選取它。任何地方都沒有可放置的空位時，會把原因顯示在頁面的上方。不傳入 `media` 時，清單不會顯示。',
      '復原與重做是標題旁邊的按鈕。連續移動同一個把手（音量、聲像）的部分、用按鍵每次 1 個步進值連續移動的部分、在同一個欄位連續輸入的部分，會 1 次復原。靜音、獨奏、拖曳移動的部分、分割、刪除、新增，則是每次復原 1 步。復原了、重做了，都會朗讀出來。',
      '儲存時，在按鈕處理的期間會顯示為處理中，讓它無法重複按下。`onSave` 回傳 `error`，或是失敗時，會把原因顯示在頁面的上方，編輯內容原樣保留。儲存之後要前往哪裡、要不要顯示通知，由使用端決定（頁面不會移動）。',
      '各片段的音量、淡入淡出與效果，沒有放進這個頁面。從 1 段音訊中選取範圍並剪出的畫面，請用 `Waveform` 製作。',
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
    inpaint: {
      nav: '重繪',
      title: '重繪局部',
      description: '只重繪塗抹的地方（這個範例不會真的生成）。',
      prompt: '把塗抹的地方換成海馬谷的圖樣',
      alt: '要重繪的圖片。集合的全貌',
      resultAlt: '重繪後的圖片。只有塗抹的地方是海馬谷的圖樣',
      accepted: '已使用這張圖片（在這個範例中，不會送到任何地方）',
    },
    video: {
      nav: '影片編輯',
      title: '編輯影片',
      description: '剪開、排列，再加上字幕（這個範例不會合成影片）。',
      crumb: '影片',
      saved: '已儲存（在這個範例中，不會送到任何地方）',
      tracks: { video: '影像', voice: '旁白', music: '音樂' },
      clips: { opening: '片頭', main: '正片' },
      media: { footage: '拍攝的影像', logo: '標誌', voice: '旁白', music: '樂曲' },
      captions: ['這是字幕的範例。', '移動播放位置，就會顯示該位置的字幕。', '字幕也可以在時間軸上移動。'],
      marker: '正片',
    },
    audio: {
      nav: '音訊編輯',
      title: '編輯音訊',
      description: '排列片段，調整音量的平衡（這個範例不會播放聲音）。',
      crumb: '音訊',
      saved: '已儲存（在這個範例中，不會送到任何地方）',
      tracks: { voice: '旁白', music: '音樂', effects: '音效' },
      clips: { intro: '前半段', outro: '後半段' },
      media: { voice: '旁白', music: '樂曲', chime: '鐘聲' },
      marker: '後半段',
    },
  },
} satisfies typeof ja;
