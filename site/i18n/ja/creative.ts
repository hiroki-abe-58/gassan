export default {
  lead: '制作ツールのページ。写真の編集は、切り抜き・色の調整・フィルターを 1 枚の写真に掛けて、保存する。部品（`ImageCropper`・`ImageAdjustPanel`・`ImageFilterPicker`・`ImagePreview`・`ImageHistogram`）を、タブと履歴でまとめたもの。画像の生成は、プロンプトと設定のフォーム・待ち行列・結果の一覧をまとめたもの。描き直しは、絵の上で範囲を塗って、そこだけを描き直させ、前後を見比べるもの（生成そのものは、どちらも利用側が呼ぶ）。動画の編集は、試写・素材と字幕の面・タイムライン（`MediaTimeline`）・字幕の編集（`CaptionEditor`）を、1 つの値と履歴でまとめたもの（動画の合成と書き出しは、利用側が行う）。音の編集は、タイムライン・ミキサー（`Mixer`）・素材の一覧を、同じように 1 つの値と履歴でまとめたもの（音を鳴らす・書き出すのは、利用側が行う）。どれも、アプリの枠（`AppShell`）の中に置く。',
  editor: {
    title: '写真の編集',
    intro:
      '`PhotoEditorPage` は、編集を値（`PhotoEdits`: 切り抜き・調整・フィルターの id）で持ち、画素は、保存を押したときにだけ作る。見えている絵と、保存される絵は同じ式。保存のときに、書き出した絵（`Blob`）と編集の値を `onSave` に渡すので、絵を送るか、値だけを残して後で続きから編集させるかは、利用側が決める。見本では、道具を切り替えて編集し、元に戻す・やり直すを試せる（保存しても、どこにも送らない）。',
    code: `import { PhotoEditorPage } from '@genelab/gassan';

<PhotoEditorPage
  title="写真を編集"
  breadcrumbs={[{ label: '写真', href: '/photos' }, { label: '編集' }]}
  src={photo.url} // 別のオリジンなら、CORS で読めること
  alt={photo.alt}
  defaultValue={photo.edits} // 前に保存した編集の続きから
  output={{ type: 'image/jpeg', quality: 0.9, maxSize: 2048 }}
  onSave={async (image, edits) => {
    await api.upload(photo.id, image); // 編集を掛けた絵
    await api.saveEdits(photo.id, edits); // 編集の値（元の絵は変えない）
  }}
  actions={<ButtonLink href="/photos">やめる</ButtonLink>}
/>`,
  },
  behavior: {
    title: '作りの考え方',
    body: [
      '道具は 3 つのタブ（切り抜き・調整・フィルター）。タブは見出しの帯に置き、絵と道具の面は、その下に並べる。器が広いときは、調整とフィルターの面が絵の横に来る。DOM の順は、どの幅でも同じ。',
      '切り抜きのタブでは、絵が `ImageCropper` になる（枠・回す・反転・数値の欄）。比率は、自由・1:1・4:3・16:9 から選ぶ。`aspects` で選択肢を替えられ、1 つだけ渡すと、その比率に固定して選択肢を出さない（アバターなら 1:1 だけ）。',
      '調整とフィルターのタブでは、絵が `ImagePreview` になる。画素を作り直さないので、スライダーを引いている間も、絵がその場で変わる。',
      '「元の色を見る」は、押すたびに切り替わるボタン（`aria-pressed`）。押している間は、調整とフィルターを掛けない絵を見せる。切り抜きは残すので、絵の位置が動かない。値は変えない。値を変える・元に戻す・やり直す・道具を替えると、押していない状態に戻る。',
      '元に戻す・やり直すは、見出しの横のボタン。同じスライダーを続けて動かした分・枠を続けて動かした分は、1 回で戻る。回す・反転・フィルター・リセット・比率の選択は、1 回ずつ戻る（比率の選択は、それで変わった枠と一緒に戻る）。戻すものが無い間は、`aria-disabled` にして、フォーカスを残す。戻した・やり直したことは、読み上げる。',
      'ヒストグラムは、調整のタブを開いている間だけ、編集を掛けた絵から数える。画素を読めない絵（別のオリジンで、CORS が無い）では、図を空のままにする。',
      '保存は、ボタンを押している間、処理中の表示にして、二重に押せないようにする。`onSave` が `error` を返すか、絵を書き出せなかったら、理由をページの上に出して、編集はそのまま残す。',
      '保存した後にどこへ移るか・知らせを出すかは、利用側が決める（ページは移動しない）。',
      'レイヤー（`LayerPanel`）は、このページには入れていない。重ねた絵を扱う画面は、部品を組み合わせて作る。描き直す範囲を塗る画面は、下の「描き直し」にある。',
    ],
  },
  generation: {
    title: '画像の生成',
    intro:
      '`GenerationStudioPage` は、プロンプトと設定（大きさ・枚数・シード）のフォーム、待ち行列（`GenerationQueue`）、結果の一覧（`ThumbnailGrid`）を 1 つのページにまとめる。ページは生成しない。「生成する」で値（`GenerationRequest`）を `onGenerate` に渡すので、利用側が自分の API を呼び、待ち行列（`jobs`）と結果（`results`）を渡し直す。見本は、本当には生成しない。頼むと待ち行列が進み、用意した図が結果に足される。',
    code: `import { Button, GenerationStudioPage } from '@genelab/gassan';

<GenerationStudioPage
  title="画像を作る"
  sizes={[
    { id: '1024x1024', label: '正方形' },
    { id: '1536x1024', label: '横長' },
    { id: '1024x1536', label: '縦長' },
  ]}
  maxCount={4}
  onGenerate={async (request) => {
    // request: { prompt, negativePrompt, size, count, seed }。受け付けたら戻る（でき上がりは待たない）
    const job = await api.generate(request);
    if (!job.ok) return { error: job.message };
    addJob(job);
  }}
  jobs={jobs} // [{ id, name, detail, status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
  results={images} // [{ id, src, fullSrc, alt, caption: 'シード 1201' }, ...]
  resultActions={(image) => (
    <Button size="sm" aria-label={\`「\${image.alt}」を削除\`} onClick={() => remove(image.id)}>
      削除
    </Button>
  )}
/>`,
  },
  generationBehavior: {
    title: '画像の生成の、作りの考え方',
    body: [
      '上から、設定のフォーム・待ち行列・結果。器が広いときは、フォームが始めの側に来て、待ち行列と結果が横に並ぶ。DOM の順は、どの幅でも同じ。',
      'プロンプトが空（空白だけ）なら、送らずに欄へフォーカスを戻して、直す所を欄に出す。送る前から責めることはしない。⌘ / Ctrl + Enter でも送れる。',
      'プロンプトと設定は、送った後も残す。少し変えて、また作るため。',
      '大きさの選択肢は `sizes` で渡す（モデルが作れる大きさは、ライブラリには分からない）。省くか 1 つだけなら、欄を出さない。枚数は `maxCount`（既定 4）まで。1 なら、欄を出さない。',
      'シードの欄は、空のままなら「決めない」（`seed: null`）。同じ数を入れると、同じ絵を作り直せる。シードを扱わないモデルなら、`seed={false}` で欄を外す。「入れたくないもの」（ネガティブプロンプト）の欄は、`negativePrompt` を渡したときだけ出す。',
      '`onGenerate` は、受け付けたら戻ればよい（でき上がりを待たなくてよい）。戻るまでは、ボタンを処理中の表示にして、二重に送れないようにする。`error` を返すと、理由をフォームの上に出す。',
      '進み具合は、待ち行列で見せる。でき上がりの知らせ（「残り 1 件」「すべて完了」）は、待ち行列のまとめが読み上げる。`jobs` は、空のときも渡しておく（読み上げの領域を、初めから置いておくため）。',
      '結果の絵は、升の中に全体を見せる（端を切らない）。絵を押すと、ビューア（`ImageViewer`）で大きく見られる。`fullSrc` を渡すと、ビューアではそちらを使う。見ている絵は id で覚えるので、見ている間に新しい絵が前に足されても、絵は替わらない。',
      '絵ごとの操作（保存・削除・これを元に作る）は、`resultActions` で渡す。ページは、どの操作も決めていない。',
      '描き直す範囲を塗る（`MaskPainter`）・前後を見比べる（`ImageCompare`）は、このページには入れていない。下の「描き直し」にある。',
    ],
  },
  inpaint: {
    title: '描き直し',
    intro:
      '`InpaintPage` は、絵の一部を描き直す（インペイント）ページ。絵の上で範囲を塗り、プロンプトを書いて「描き直す」と、値（`InpaintRequest`: プロンプトと塗った範囲）を `onGenerate` に渡す。ページは生成しない。利用側が自分の API を呼び、描き直した絵を `result` で渡すと、前後の比較に替わって、採るか、戻って直すかを選べる。見本は、本当には生成しない。塗った所だけを、別の図に替える。',
    code: `import { useState } from 'react';
import { InpaintPage, renderMask, type InpaintResult } from '@genelab/gassan';

const [result, setResult] = useState<InpaintResult | null>(null);

<InpaintPage
  title="一部を描き直す"
  src={photo.url}
  alt={photo.alt}
  width={photo.width} // 絵の画素数
  height={photo.height}
  onGenerate={async ({ prompt, strokes }) => {
    // マスクの絵が要る API なら、塗った範囲を絵にする（塗った所が白・ほかが黒）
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
  onDiscard={() => setResult(null)} // 塗った範囲とプロンプトは残る
/>`,
  },
  inpaintBehavior: {
    title: '描き直しの、作りの考え方',
    body: [
      '上から、塗る面・指示のフォーム。器が広いときは、フォームが絵の横に来る。DOM の順は、どの幅でも同じ。',
      '範囲は `MaskPainter` で塗る（ブラシ・消しゴム・太さ・元に戻す・やり直す。キーでも塗れる）。ページは、塗った線（`MaskStroke[]`）を値として持つだけで、画素は作らない。マスクの絵が要るなら、`onGenerate` の中で `renderMask` に渡す。受け取る側の決まり（白黒・透け・反転）は、そこで合わせる。',
      '範囲を塗っていない（消しゴムの線だけも同じ）か、プロンプトが空なら、送らない。足りない所へフォーカスを移して（両方とも足りなければ、先にある塗る面へ）、理由を出す。送ろうとする前から責めることはしない。⌘ / Ctrl + Enter でも送れる。',
      'プロンプトは、既定で必須。塗った所を消すだけのように、範囲だけで足りるなら、`promptRequired={false}` にする。',
      '`onGenerate` は、でき上がるまで待ってよい。戻るまでは、ボタンを処理中の表示にして、範囲を塗れなくする（送った範囲と、見えている範囲がずれないように）。`error` を返すと、理由をフォームの上に出す。範囲とプロンプトは残る。',
      '描き直した絵を `result` で渡すと、塗る面とフォームの代わりに、前後の比較（`ImageCompare`）を出す。比較の形は、絵の画素数（`width`・`height`）から決めて、塗る面と同じ大きさにする。面が替わっても、絵の位置と大きさが変わらない。',
      '面が替わると、押したボタンが消える。比較に替わったら見出しへ、塗る面に戻ったらプロンプトへ、フォーカスを移す。',
      '「戻って直す」は `onDiscard` を呼ぶだけ。`result` を外すのは利用側で、外すと、塗った範囲とプロンプトを残したまま、塗る面に戻る。範囲を少し広げて、もう一度描き直せる。塗る部品の「やり直す」（取り消した線を戻す）とは、語を分けている。',
      '「この絵にする」は `onAccept` を呼ぶ。保存した後にどこへ移るか・知らせを出すかは、利用側が決める（ページは移動しない）。`error` を返すと、理由を比較の上に出す。',
    ],
  },
  video: {
    title: '動画の編集',
    intro:
      '`VideoEditorPage` は、動画の編集を値（`VideoProject`: トラックとクリップ・字幕・マーカー）で持つ。ページは、動画を合成しない。値は「どの素材の、どこからどこまでを、いつ出すか」の表で、保存のときに `onSave` に渡すので、利用側がその表から動画を書き出す。試写には、`src` の動画をそのまま流し、編集している字幕を上に重ねる。見本では、クリップを動かす・切る・足す、字幕とマーカーを直す、元に戻す・やり直すを試せる（保存しても、どこにも送らない）。',
    code: `import { VideoEditorPage, formatCaptions, parseCaptions } from '@genelab/gassan';

<VideoEditorPage
  title="紹介の動画"
  src={project.previewUrl} // 試写に流す動画（元の動画か、仮に合成した動画）
  duration={project.duration} // タイムラインの全体の長さ（秒）
  media={[
    { id: 'footage', title: '撮った映像', duration: 96, group: 'video' },
    { id: 'song', title: '曲', duration: 180, group: 'audio' },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'video',
        title: '映像',
        group: 'video',
        // 素材の 12 秒目から、5 秒ぶんを使う
        clips: [{ id: 'opening', title: 'オープニング', start: 0, duration: 5, mediaId: 'footage', offset: 12 }],
      },
      { id: 'music', title: '音楽', group: 'audio', clips: [] },
    ],
    captions: parseCaptions(project.vtt), // 字幕のファイルから
    markers: [{ id: 'marker-1', time: 5, title: '本編' }],
  }}
  onSave={async ({ tracks, captions, markers }) => {
    // 値を残す。動画に書き出すのは、利用側（この表を、書き出しの処理に渡す）
    await api.saveProject(project.id, { tracks, markers, vtt: formatCaptions(captions) });
  }}
/>`,
  },
  videoBehavior: {
    title: '動画の編集の、作りの考え方',
    body: [
      '上から、試写と、素材・字幕の面。その下に、タイムラインと、選んだ物を直す所。器が広いときは、面が試写の横に来て、高さを試写に合わせる（面の中は、自作のスクロールバーで送る）。DOM の順は、どの幅でも同じ。',
      'タイムラインは `MediaTimeline`。クリップは、引くか Alt + 矢印キーで動かし、選ぶと両端の摘みで長さを変えられる。「再生位置で分割」と「クリップを削除」（Delete / Backspace）も使える。トラックに組（`group`）を付けると、映像のクリップを音のトラックへは移せない。',
      'クリップは、素材の id（`mediaId`）と頭出し（`offset`）を持てる。始めの端を引くと頭出しも同じだけ動き、分割した後ろの半分は、進めた頭出しを持つ。素材（`media`）が分かっているクリップは、素材の外へは伸ばせない（摘みが、そこで止まる）。素材に音の山（`peaks`。`readAudioPeaks` で作れる）を渡すと、クリップの中に、使っている所の波形を描く。',
      '素材の一覧の「足す」は、同じ組のトラックの、再生位置にいちばん近い空きへクリップを足して、選ぶ。置ける空きがどこにも無ければ、理由をページの上に出す。`media` を渡さなければ、一覧もタブも出さない。',
      '字幕は、タイムラインのいちばん上のトラックにもなる。字幕のクリップを動かす・端を引く・分ける・消すと、字幕の行（`CaptionCue`）が変わる。文は、字幕のタブ（`CaptionEditor`）か、クリップを選んで下の欄で直す。字幕のファイルとは、`parseCaptions` と `formatCaptions` で行き来する。',
      '試写の字幕は、video のテキストトラックに書く。全画面でも出て、見た目は利用者の字幕の設定に従う。文の無い行と、時間が逆の行は出さない。',
      'マーカーは、タイムラインの「マーカーを付ける」で、再生位置に付く。押すと、そこへ動いて、下の欄で名前と時間を直せる。消すのも、そこから。消したら、フォーカスを欄の枠へ移す（消えたボタンと一緒に、フォーカスを失わない）。',
      '元に戻す・やり直すは、見出しの横のボタン。キーで 1 刻みずつ続けて動かした分・同じ欄に続けて打った分は、1 回で戻る。引いて動かした分・分割・削除・足したことは、1 回ずつ戻る。戻した・やり直したことは、読み上げる。',
      '再生位置は、試写・タイムライン・字幕の行の「ここへ移動」・マーカーのどれからでも動かせ、どれにも同じ位置が出る。再生している間は、動画の進み（1 秒に数回）に合わせて動く。',
      '保存は、ボタンを押している間、処理中の表示にして、二重に押せないようにする。`onSave` が `error` を返すか、失敗したら、理由をページの上に出して、編集はそのまま残す。保存した後にどこへ移るか・知らせを出すかは、利用側が決める（ページは移動しない）。',
      'このページは、動画を合成しない。切り替えの効果・音量・重ね合わせを試写で確かめたいなら、利用側で仮の動画を作って `src` に渡す。音の釣り合いを取る画面は、下の「音の編集」にある。',
    ],
  },
  audio: {
    title: '音の編集',
    intro:
      '`AudioEditorPage` は、音の編集を値（`AudioProject`: トラックとクリップ・トラックごとの音量とパン・ミュート・ソロ・全体の音量・マーカー）で持つ。ページは、音を鳴らさない。値は「どの素材の、どこからどこまでを、いつ、どの音量で鳴らすか」の表で、変わるたびに `onValueChange` で知らせ、保存のときに `onSave` に渡す。鳴らす・書き出すのは利用側（Web Audio など）で、再生位置・再生しているか・いまの音の大きさを、ページに渡し直す。見本は、音を鳴らさない。再生を押すと、再生位置が進み、波形の高さに合わせてメーターが振れる。',
    code: `import { useState } from 'react';
import { AudioEditorPage, mixerGain, readAudioPeaks, type AudioProject } from '@genelab/gassan';

// 波形は、素材を読み込んだときに作っておく（サーバーで作って渡してもよい）
const { peaks, duration } = await readAudioPeaks(voiceFile, { count: 600 });

const [time, setTime] = useState(0);
const [playing, setPlaying] = useState(false);

<AudioEditorPage
  title="番組の音"
  duration={project.duration} // タイムラインの全体の長さ（秒）
  media={[
    { id: 'voice', title: 'ナレーション', duration, peaks },
    { id: 'song', title: '曲', duration: 180, peaks: songPeaks },
  ]}
  defaultValue={{
    tracks: [
      {
        id: 'voice',
        title: 'ナレーション',
        volume: 0.9,
        pan: 0,
        muted: false,
        solo: false,
        // 素材の 3 秒目から、6 秒ぶんを使う
        clips: [{ id: 'intro', title: '前半', start: 2, duration: 6, mediaId: 'voice', offset: 3 }],
      },
      { id: 'music', title: '音楽', volume: 0.5, pan: 0, muted: false, solo: false, clips: [] },
    ],
    markers: [{ id: 'marker-1', time: 12, title: '後半' }],
    volume: 0.8, // 全体の音量
  }}
  onValueChange={(next: AudioProject) => {
    // 鳴らしている音に当てる。ミュートとソロは、mixerGain が音量にまとめる
    for (const track of next.tracks) engine.setGain(track.id, mixerGain(track, next.tracks), track.pan);
    engine.setMasterGain(next.volume);
    engine.setClips(next.tracks);
  }}
  currentTime={time} // 再生している間は、利用側が進める
  onSeek={(to) => {
    engine.seek(to);
    setTime(to);
  }}
  playing={playing}
  onPlayingChange={(next) => {
    if (next) engine.play(setTime); // 進むたびに、位置を知らせてもらう
    else engine.pause();
    setPlaying(next);
  }}
  levels={meters} // { tracks: { voice: 0.4, music: 0.2 }, master: [0.5, 0.45] }
  onSave={async (value) => {
    await api.saveProject(project.id, value); // 値を残す。音に書き出すのは、利用側
  }}
/>`,
  },
  audioBehavior: {
    title: '音の編集の、作りの考え方',
    body: [
      '上から、再生の操作・タイムライン・ミキサー・素材の一覧・選んだ物を直す所。器が広いときは、素材の一覧と、選んだ物を直す所が、ミキサーの横に来る。DOM の順は、どの幅でも同じ。',
      'タイムラインは `MediaTimeline`。クリップの動かし方・端の引き方・分割・削除・マーカーは、動画の編集と同じ（値を作り直す仕組みも、履歴も、同じものを使っている）。クリップは、素材の id（`mediaId`）と頭出し（`offset`）を持て、素材（`media`）が分かっているクリップは、素材の外へは伸ばせない。',
      '素材に音の山（`peaks`。`readAudioPeaks` で作れる）を渡すと、クリップの中に、使っている所の波形を描く。切る・端を引く・足すの後も、そのクリップの所の波形になる。波形は飾りで、読み上げない（クリップの名前と時間は、読み上げる）。',
      'ミキサーは `Mixer`。トラックごとに、パン・音量・ミュート・ソロを持ち、最後に、全体の音量のチャンネルが並ぶ（全体には、パン・ミュート・ソロを出さない。ほかのソロでも黙らない）。値は、そのまま `mixerGain` に渡せる（ミュートなら 0、どれかがソロなら、ソロでないトラックは 0）。',
      'メーターは、`levels` を渡したトラックと全体にだけ出す。ページは音を測らない。利用側が、鳴らしている音から測って渡す（2 つ渡すと、左右）。',
      '再生の操作（再生・一時停止・先頭へ戻る）は、`onPlayingChange` を渡したときだけ出す。ページは、再生しているかも、再生位置も、渡された値で描く（`currentTime` を省くと、再生位置だけはページが持つ）。目盛り・マーカー・「先頭へ戻る」で位置を動かすと、`onSeek` で知らせる。',
      '素材の一覧の「足す」は、同じ組のトラックの、再生位置にいちばん近い空きへクリップを足して、選ぶ。置ける空きがどこにも無ければ、理由をページの上に出す。`media` を渡さなければ、一覧を出さない。',
      '元に戻す・やり直すは、見出しの横のボタン。同じ摘み（音量・パン）を続けて動かした分・キーで 1 刻みずつ続けて動かした分・同じ欄に続けて打った分は、1 回で戻る。ミュート・ソロ・引いて動かした分・分割・削除・足したことは、1 回ずつ戻る。戻した・やり直したことは、読み上げる。',
      '保存は、ボタンを押している間、処理中の表示にして、二重に押せないようにする。`onSave` が `error` を返すか、失敗したら、理由をページの上に出して、編集はそのまま残す。保存した後にどこへ移るか・知らせを出すかは、利用側が決める（ページは移動しない）。',
      'クリップごとの音量・フェード・エフェクトは、このページには入れていない。1 本の音の範囲を選んで切り出す画面は、`Waveform` で作る。',
    ],
  },
  a11yCaption: '制作ツールのページの仕様',
  samples: {
    nav: '写真の編集',
    title: '写真を編集',
    description: '切り抜いて、色を整えて、保存する。',
    crumb: '写真',
    alt: '編集している図。渦を巻く模様',
    saved: '保存しました（この見本では、どこにも送りません）',
    generation: {
      nav: '画像の生成',
      title: '画像を作る',
      description: 'プロンプトから図を作る（この見本は、本当には生成しません）。',
      prompt: 'マンデルブロ集合、タツノオトシゴの谷、青と金',
      sizes: { square: '正方形', wide: '横長', tall: '縦長' },
      alts: ['集合の全体', 'タツノオトシゴの谷', '枝分かれの先', 'ゾウの谷'],
      seed: 'シード',
      remove: '削除',
      removeNames: ['「集合の全体」を削除', '「タツノオトシゴの谷」を削除', '「枝分かれの先」を削除', '「ゾウの谷」を削除'],
    },
    inpaint: {
      nav: '描き直し',
      title: '一部を描き直す',
      description: '塗った所だけを描き直す（この見本は、本当には生成しません）。',
      prompt: '塗った所を、タツノオトシゴの谷の模様にする',
      alt: '描き直す図。集合の全体',
      resultAlt: '描き直した図。塗った所だけ、タツノオトシゴの谷の模様',
      accepted: 'この絵にしました（この見本では、どこにも送りません）',
    },
    video: {
      nav: '動画の編集',
      title: '動画を編集',
      description: '切って、並べて、字幕を付ける（この見本は、動画を合成しません）。',
      crumb: '動画',
      saved: '保存しました（この見本では、どこにも送りません）',
      tracks: { video: '映像', voice: 'ナレーション', music: '音楽' },
      clips: { opening: 'オープニング', main: '本編' },
      media: { footage: '撮った映像', logo: 'ロゴ', voice: 'ナレーション', music: '曲' },
      captions: ['これは字幕のサンプルです。', '再生位置を動かすと、その位置の字幕が出ます。', '字幕は、タイムラインの上でも動かせます。'],
      marker: '本編',
    },
    audio: {
      nav: '音の編集',
      title: '音を編集',
      description: 'クリップを並べて、音量の釣り合いを取る（この見本は、音を鳴らしません）。',
      crumb: '音',
      saved: '保存しました（この見本では、どこにも送りません）',
      tracks: { voice: 'ナレーション', music: '音楽', effects: '効果音' },
      clips: { intro: '前半', outro: '後半' },
      media: { voice: 'ナレーション', music: '曲', chime: 'チャイム' },
      marker: '後半',
    },
  },
};
