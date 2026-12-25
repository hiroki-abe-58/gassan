export default {
  lead: '音声と動画を編集する画面のための部品。波形と範囲の選択、複数トラックのタイムラインとマーカー、ミキサーとレベルメーター、字幕の編集。部品は音も映像も流さない。時間・並び・値を受け取って描き、動かした結果を知らせるだけ。鳴らす・切り出す・保存するのは、利用側。',
  waveform: {
    title: '波形',
    intro: '`Waveform` は、音声の山（`peaks`）を棒で描き、その上に再生位置と範囲を重ねる。`onSeek` を渡すと波形の全体が再生位置のスライダーになり、`selection`・`defaultSelection`・`onSelectionChange` のどれかを渡すと、範囲の 2 つの摘みが出る。',
    exampleTitle: '範囲を選んで再生する',
    exampleDescription: '波形を押すと、再生位置がそこへ移る。両端の摘みで範囲を変え、「範囲を再生」で、その間だけを鳴らす。',
    notes: [
      '再生位置（`currentTime`）は利用側が渡す。`audio` 要素の `timeupdate` は 1 秒に数回しか来ないので、線を滑らかに動かすなら、鳴っている間だけ `requestAnimationFrame` で位置を読む。',
      '`onSeek` を渡さずに `currentTime` だけを渡すと、位置を見せるだけになる（動かせない）。再生位置も範囲も動かせないときは、全体が 1 枚の絵（`role="img"`）。',
      '波形の下の時間（「0:03.0 – 0:09.0」）は、目に見せるだけ。読み上げでは、摘みが自分の時間を言う（「範囲の始め、3 秒」）。',
      '始めの摘みは終わりを越えず、終わりの摘みは始めより前へ行かない。2 つが同じ位置に重なったら、前半では終わりの摘み、後半では始めの摘みが掴める（端で重なっても、動ける側を掴める）。',
      '刻み（`step`）は、既定で 0.1 秒。整数を渡すと、時間の表記から小数が消える。動画のコマに合わせるなら、1 コマの秒（毎秒 30 コマなら `1 / 30`）を渡す。',
      '山の数を、表示の幅に合わせる必要はない（升目を、面の幅へ引き伸ばして描く）。200〜1000 個ほどが目安。',
      '高さは `--g-waveform-block-size`（既定 6rem）。時間の向きは文の向きに従わないので、右から左の言語でも、左が始め。',
    ],
  },
  peaks: {
    title: '山を作る',
    intro: '`readAudioPeaks` は、音声のファイル（`Blob`）か中身（`ArrayBuffer`）を受け取り、山の並びと長さを返す。全体を `count` 個（既定 512）に区切り、区切りごとに、すべてのチャンネルの中でいちばん大きい振れを取る。',
    notes: [
      '音声を解くのはブラウザ（Web Audio）。解いた音は、圧縮していない形で、まるごとメモリに載る（44.1 kHz のステレオ 1 時間で、およそ 1.3 GB）。長い音声の山は、サーバーで作って、数の並びだけを渡す。',
      '大きさは揃えない。静かな録音は、低い山のまま出る。面いっぱいに見せたいときは、いちばん大きい山で全体を割ってから渡す。',
      'ブラウザが解けない形式・壊れたファイルでは、reject する。待っている間と、失敗したときの見せ方は、利用側が決める。',
    ],
  },
  timeline: {
    title: 'タイムライン',
    intro: '`MediaTimeline` は、複数のトラックにクリップを並べる編集の面。クリップを掴んで動かす・別のトラックへ移す・両端を引いて長さを変える・再生位置で分ける・拡大と縮小・再生位置の移動まで持つ。部品は `tracks` を書き換えない。動かした結果を `onClipChange` で、分ける位置を `onClipSplit` で知らせるので、利用側が置き直す。',
    exampleTitle: 'クリップを動かして、切る',
    exampleDescription: 'クリップを引くと、置く先が破線の枠で出る。選ぶと両端に摘みが出て、長さを変えられる。目盛りの帯を押すと再生位置が移り、「再生位置で分割」で、選んだクリップをそこで 2 つに分ける。',
    notes: [
      '渡すものによって、できることが決まる。`onSelect` でクリップがボタンになり、`onClipChange` で動かせるようになり、`onClipSplit` で分割のボタンが出て、`onSeek` で目盛りの帯が再生位置のスライダーになる。どれも渡さなければ、見せるだけ。',
      '同じトラックのクリップは重ならない。引いた先が塞がっていれば、いちばん近い空きへ寄せる。入る空きがどこにも無いトラックへは、移らない。',
      '引く操作だけに頼らない。キーでも動かせるが、細かい値を狙うのは手間なので、選んだクリップの始まりと長さを数値で変える欄を、利用側で添える（上の見本のように）。`onClipChange` を渡して `onSelect` を渡さないと、開発時に警告を出す。',
      '端の摘みは、引いている間は見た目だけを変え、離したときに 1 回だけ知らせる（`kind` は `start` か `end`）。隣のクリップと全体の端で止まり、刻み 1 つより短くはならない。',
      '`locked` を付けたトラックとクリップは、選べるが、動かせない・分けられない。鍵の掛かったトラックへは、ほかのクリップも入らない。',
      'トラックに `group` を付けると、クリップは同じ組のトラックの間でだけ移せる（映像のクリップを、音のトラックへ落とさせない）。引いても、Alt + ↑ / ↓ でも、ほかの組のトラックは飛ばす。`group` を省いたトラックどうしは、同じ組。',
      'クリップに `trimLimit` を付けると、端をその長さまでしか伸ばせない（`start` は始めの端を前へ、`end` は終わりの端を後ろへ、あと何秒伸ばせるか）。素材より長くできないクリップに使う。摘みは、刻みの内側で止まる。短くするのは、止めない。',
      'クリップに `peaks`（音の山。0〜1）を付けると、名前の下に波形を描く。飾りなので、読み上げには出ない。山は、クリップのいまの長さに当てる。端を引いている間は、山を時間に留め（縮めた所は隠れ、伸ばした所は空く）、引き終えたら、利用側が新しい長さの山を渡し直す。`VideoEditorPage` は、素材の山（`media` の `peaks`）から、クリップが使っている所を自分で切り出す。',
      '`onClipRemove` を渡すと「クリップを削除」のボタンが出て、選んだクリップを消す知らせが届く（クリップの上の Delete / Backspace でも）。消えたら、名前を読み上げ、フォーカスを同じトラックの隣のクリップへ送る。部品は元に戻す道を持たないので、利用側で用意する。',
      'タッチでは、クリップを長押し（0.3 秒）してから引く。すぐに指を動かすと、窓が横に送られる。引いている途中で Esc を押すと、やめる。',
      '拡大率（`zoom`）は、1 秒あたりの px。既定は 40 で、ボタンを押すたびに 2 倍・半分になる（`minZoom` の既定は 5、`maxZoom` は 320）。拡大しても、窓の真ん中の時間は動かない。再生位置を追って、窓が勝手に動くことはない。',
      '刻み（`step`）は、既定で 0.1 秒。動かす・長さを変える・再生位置の、すべてがこの刻みに合う。トラックの高さは `--g-media-timeline-track-size`（既定 3rem）。クリップの色は、`color` に CSS の色を渡して変える。',
      '時間の向きは文の向きに従わないので、右から左の言語でも、左が始め。',
    ],
  },
  markers: {
    title: 'マーカー',
    intro: '`MediaTimeline` に `markers` を渡すと、目盛りの下にマーカーの段が出る。章の頭・直す所・拍の位置のような、時間の印を置く。札の左の端がその時間で、線がトラックの下まで伸びる。部品は `markers` を書き換えない。動かした結果を `onMarkerChange` で、付ける位置を `onMarkerAdd` で知らせるので、利用側が並びを作り直す。',
    exampleTitle: 'マーカーを付けて、動かす',
    exampleDescription: '「マーカーを付ける」で、再生位置にマーカーが付く。札を引くと時間が変わり、押すと再生位置がそこへ移って、名前と時間を直す欄が開く。',
    notes: [
      '渡すものによって、できることが決まる。`onMarkerSelect` でマーカーがボタンになり、`onMarkerChange` で動かせるようになり、`onMarkerAdd` で「マーカーを付ける」のボタンが出る。`markers` だけなら、見せるだけ。',
      '押したときに何をするかは、利用側が決める。部品は、押したマーカーを知らせるだけ（再生位置を移す・名前を直す欄を開く・消す、のどれにも使える）。',
      '動かすのは、掴んで引くか、Alt + ← / →。引いている間は札と線だけが動き、離したときに 1 回だけ知らせる。全体の長さの外へは出ない。ほかのマーカーは飛び越えられ、同じ時間にも置ける。',
      '引く操作だけに頼らない。押したマーカーの時間を数値で変える欄を、利用側で添える（上の見本のように）。`onMarkerChange` を渡して `onMarkerSelect` を渡さないと、開発時に警告を出す。',
      '「マーカーを付ける」は、再生位置（`currentTime`）の秒を、刻みに合わせて知らせる。再生位置を渡していない間は、押せない。名前と `id` は、利用側が付ける。',
      '札は、次のマーカーの手前で切って「…」にする（重ねて、名前を隠さない）。押せる大きさ（24px）は割らない。終わりの際のマーカーは、札を線の左へ出す。',
      '色は、`color` に CSS の色を渡して変える。色だけで種類を分けない（名前にも書く）。',
      '`markers` に空の並びを渡しても、段は出る（これから付ける先が見える）。段を出さないなら、`markers` を渡さない。',
    ],
  },
  mixer: {
    title: 'ミキサー',
    intro: '`Mixer` は、チャンネルを横に並べて、それぞれに、音量（縦のフェーダー）・左右の位置（パン）・ミュート・ソロ・メーターを持たせる。部品は音を鳴らさず、値も持たない。変えた後の並びを `onChannelsChange` で知らせるので、利用側が `channels` を更新して、音に当てる。',
    exampleTitle: '3 つの音を混ぜる',
    exampleDescription: '「音を鳴らす」を押すと、Web Audio で 3 つの音が鳴り、メーターが動く。フェーダーで音量、パンで左右、ミュートとソロで鳴らすチャンネルを決める。「全体」は、まとめた後の音量。',
    notes: [
      '値を渡した操作だけが出る。`pan` を渡したチャンネルにパンの摘みが、`muted`・`solo` を渡したチャンネルにそれぞれのボタンが、`level` を渡したチャンネルにメーターが出る。押していない間の `muted`・`solo` には `false` を渡す（省くと、ボタンが出ない）。全体の音量のように、音量だけのチャンネルも作れる。',
      '音量は 0〜1（`HTMLMediaElement.volume`・`GainNode.gain` と同じ向き）、パンは -1（左）〜 1（右）（`StereoPannerNode.pan` と同じ）。範囲の外の値は、中に収めて描く。',
      'ミュートとソロを踏まえた音量は、`mixerGain(channel, channels)` が返す。ミュートなら 0。どれかがソロなら、ソロでないチャンネルは 0。ソロは 1 つに限らない。`solo` を渡していないチャンネルは、ほかのソロで黙らない。',
      '鳴っていないチャンネル（ミュート、または、ほかのソロで黙っている）は、フェーダーの色を落とす。',
      'メーターは、いまの振れ（0〜1）を受け取り、dB（-60〜0）の目盛りで描く。2 つ渡すと、左右の 2 本。1 以上は音割れで、棒の色が替わり、「音割れ」と読む。部品は音を測らないので、振れは利用側が渡す（Web Audio の `AnalyserNode` など）。',
      'メーターだけを使うなら、`LevelMeter`（録音の入力・読み上げた音声の大きさ）。既定は横で、`orientation="vertical"` で縦になる。',
      'フェーダーは、`Modal.Slider` の `orientation="vertical"`。ミキサーの外でも、縦のスライダーとして使える（下が最小）。',
      'チャンネルが器に入りきらないときは、横に送る。チャンネルの幅は 5.5rem。名前が入りきらないときは、省略記号で切る（読み上げは、名前の全部）。',
      'パンは、文の向きに関わらず、左が左。',
    ],
  },
  captions: {
    title: '字幕の編集',
    intro: '`CaptionEditor` は、時間つきの字幕の行（開始・終了・本文）を、一覧で直す。文字起こしや動画の生成で出てきた字幕の、手直しに使う。部品は値を持たない。変えた後の並びを `onCuesChange` で知らせるので、利用側が `cues` を更新する。',
    exampleTitle: '字幕を直す',
    exampleDescription: '時間と本文を直すと、下の WebVTT がその場で変わる。再生位置のスライダーを動かすと、その時間に出ている行に印が付く。',
    notes: [
      '時間の欄は「1:23.4」の形で見せる。打った文字は、フォーカスを外すか Enter で読み取る（「83.4」「0:01:23.4」も受ける）。読めなければ、元の値に戻す。↑ と ↓ は、刻み（`step`。既定 0.1 秒）1 つぶん動かす。',
      '終了が開始より後でない行には、誤りの知らせを出す。前の行に重なる行には、知らせだけを出す（重なる字幕は、形式の上では書ける）。どちらも、部品は値を直さない。直すのは人。',
      '行は、渡した順のまま描く。時間で並べ替えない（開始の時間を打っている途中で、行が動かないように）。並べ替えるなら、利用側で `cues` を並べ替えて渡す。',
      '`currentTime` を渡すと、その時間に出ている行に印が付く（地と枠の色が変わり、番号が太くなる）。「字幕を足す」は、その位置に、時間の順に合う所へ 2 秒の行を作る。渡さなければ、最後の行の後ろに作る。',
      '`onSeek` を渡すと、行に「ここへ移動」が出る。行の開始の時間が届くので、動画の `currentTime` に入れる。',
      '`duration` を渡すと、時間をその中に収める。',
      '足したら新しい行の本文へ、消したら次の行の本文へ、フォーカスが移る。足した・消したは、読み上げる。',
      'ファイルとの行き来は、`parseCaptions(text)` と `formatCaptions(cues, format)`。読むほうは、WebVTT と SRT を見分ける。書くほうは、既定が WebVTT（`\'srt\'` で SRT）で、開始の早い順に並べ、本文が空の行は書かない。',
      '書いた WebVTT は、`VideoPlayer` の `tracks` に渡せる（`URL.createObjectURL(new Blob([vtt], { type: \'text/vtt\' }))`）。',
      '狭い器では、時間の 2 つを 1 段に、本文とボタンをその下に置く。',
    ],
  },
  keys: {
    timelineIntro: 'タイムラインは、Tab で「操作の帯 → 再生位置 → マーカー → クリップ」の順に移る（操作の帯の中は ← → で移る）。マーカーは、時間の順。クリップは、上のトラックから、時間の順。選んだクリップのすぐ後ろに、両端の摘みが続く。',
    mixerIntro: 'ミキサーは、Tab で、チャンネルごとに「パン → 音量 → ミュート → ソロ」の順に移る。摘みは、→ と ↑ で刻み 1 つぶん増え、← と ↓ で減る（Page Up / Page Down で大きく、Home / End で端へ）。ボタンは、Enter か Space で入れ替える。',
    timelineCaption: 'タイムラインのキー操作',
    timelineRows: [
      { key: 'Enter / Space', action: 'クリップを選ぶ / 選ぶのをやめる（マーカーでは、押したことを知らせる）' },
      { key: 'Alt + ← / →', action: 'クリップかマーカーを、刻み 1 つぶん動かす（クリップは、隣に当たったら飛び越える）' },
      { key: 'Alt + ↑ / ↓', action: '上 / 下のトラック（同じ組）の、いちばん近い空きへ移す' },
      { key: 'Delete / Backspace', action: 'フォーカスのあるクリップを消す（`onClipRemove` を渡したとき）' },
      { key: '← / →', action: '両端の摘みと再生位置を、刻み 1 つぶん動かす（波形と同じ）' },
      { key: 'Esc', action: '引いている途中で、やめる' },
    ],
    title: 'キーボード',
    intro: '再生位置と、範囲の 2 つの摘みは、どれもブラウザのスライダー。Tab で「再生位置 → 範囲の始め → 範囲の終わり」の順に移る。',
    tableCaption: '波形のキー操作',
    head: { key: 'キー', action: '動き' },
    rows: [
      { key: '← / →', action: '刻み 1 つぶん、戻す / 進める（↓ / ↑ も同じ）' },
      { key: 'Page Down / Page Up', action: '大きく戻す / 進める（幅はブラウザが決める）' },
      { key: 'Home / End', action: '始め / 終わりへ（範囲の摘みは、もう一方の摘みを越えない）' },
    ],
  },
  choose: {
    title: 'どれを使うか',
    tableCaption: '時間や範囲を扱う部品の使い分け',
    head: { part: '部品', when: '使う場面' },
    rows: [
      { part: 'Waveform', when: '音の形を見ながら、位置を探す・範囲を切り出す所（音声の編集・文字起こしの確認・切り抜き）' },
      { part: 'MediaTimeline', when: '複数のトラックに素材を並べて、順番と長さを組む所（動画の編集・音声の重ね録り・字幕の割り付け）' },
      { part: 'Mixer', when: '複数の音の、音量と左右を決める所（動画の音の調整・音楽の制作・配信の音）' },
      { part: 'LevelMeter', when: 'いまの音の大きさを見せる所（録音の入力・マイクの確認）' },
      { part: 'CaptionEditor', when: '時間つきの字幕の行を直す所（文字起こしの手直し・動画の字幕づくり）' },
      { part: 'AudioPlayer', when: '音声を聞くだけの所（再生・音量・速度まで、ひと揃い）' },
      { part: 'RangeSlider', when: '音の形が要らない、数の範囲を選ぶ所（価格・年齢）' },
    ],
  },
  codeCaption: '使い方',
  code: `import { Waveform, readAudioPeaks } from '@genelab/gassan';

const { peaks, duration } = await readAudioPeaks(file); // file は、選んだ音声のファイル

<Waveform
  label="インタビューの音声"
  peaks={peaks}
  duration={duration}
  currentTime={time}
  onSeek={(next) => { audio.currentTime = next; setTime(next); }}
  selection={selection} // [始め, 終わり]（秒）
  onSelectionChange={setSelection}
/>`,
  timelineCodeCaption: 'タイムラインの使い方',
  timelineCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="紹介の動画"
  tracks={tracks} // [{ id, title, clips: [{ id, title, start, duration }] }]（秒）
  duration={30}
  currentTime={time}
  onSeek={setTime}
  selectedId={selectedId}
  onSelect={setSelectedId}
  // 部品は tracks を書き換えない。知らせを受けて、利用側が置き直す
  onClipChange={({ clip, trackId, start, duration }) => moveClip(clip.id, trackId, start, duration)}
  onClipSplit={({ clip, trackId, at }) => splitClip(clip.id, trackId, at)}
  onClipRemove={({ clip }) => removeClip(clip.id)}
/>`,
  markersCodeCaption: 'マーカーの使い方',
  markersCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="紹介の動画"
  tracks={tracks}
  duration={30}
  currentTime={time}
  onSeek={setTime}
  markers={markers} // [{ id, time, title }]（秒）
  onMarkerSelect={(marker) => setTime(marker.time)}
  // 部品は markers を書き換えない。知らせを受けて、利用側が作り直す
  onMarkerChange={({ marker, time }) => moveMarker(marker.id, time)}
  onMarkerAdd={(time) => addMarker(time)} // 再生位置の秒
/>`,
  mixerCodeCaption: 'ミキサーの使い方',
  mixerCode: `import { Mixer, mixerGain } from '@genelab/gassan';

<Mixer
  label="ミキサー"
  channels={channels} // [{ id, title, volume, pan, muted, solo, level }]
  onChannelsChange={setChannels} // 変えた後の並びが届く
/>

// 音に当てる（Web Audio の例）
for (const channel of channels) {
  nodes[channel.id].gain.gain.value = mixerGain(channel, channels); // ミュートとソロを踏まえた音量
  nodes[channel.id].pan.pan.value = channel.pan ?? 0;
}`,
  captionsCodeCaption: '字幕の編集の使い方',
  captionsCode: `import { CaptionEditor, formatCaptions, parseCaptions } from '@genelab/gassan';

// 文字起こしの結果（WebVTT か SRT）を、行の並びに直す
const [cues, setCues] = useState(() => parseCaptions(transcript));

<CaptionEditor
  label="字幕"
  cues={cues}
  onCuesChange={setCues} // 変えた後の並びが届く
  duration={video.duration}
  currentTime={time} // この時間に出ている行に、印が付く
  onSeek={(at) => (video.currentTime = at)}
/>

// 保存するとき
const vtt = formatCaptions(cues); // 'srt' を渡すと SRT`,
  a11yCaption: '波形・タイムライン・ミキサー・字幕の編集の振る舞い',
};
