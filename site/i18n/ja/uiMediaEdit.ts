export default {
  lead: '音声と動画を編集する画面のための部品。波形と、範囲の選択。部品は音を鳴らさない。山の並びと時間を受け取って描き、動かした位置と範囲を知らせるだけ。鳴らす・切り出す・保存するのは、利用側。',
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
  keys: {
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
  a11yCaption: '波形の振る舞い',
};
