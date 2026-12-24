export default {
  lead: 'ImageCropper は、絵の上の枠で、切り抜く範囲を決める部品。90 度ずつの回転と、左右・上下の反転も持つ。色は ImageAdjustPanel のスライダーと ImageFilterPicker のフィルターで決めて、ImagePreview がその場で見せる。編集した絵は renderImage で書き出す（Canvas 2D。依存は足していない）。',
  cropper: {
    title: '切り抜き・回転・反転',
    intro:
      '`ImageCropper` は、枠を掴んで動かし、角と辺のつまみで大きさを変える。`aspect` を渡すと、比率を固定する。値（`ImageCrop`）は、回して反転した後の絵に対する割合（0〜1）なので、絵の画素数や、画面に出ている大きさに依らない。',
    exampleTitle: '比率を選んで切り抜く',
    exampleDescription: '枠を動かして「切り抜いて書き出す」を押すと、切り抜いた絵が下に出る。',
  },
  avatar: {
    title: '丸い枠',
    intro:
      '`shape="round"` は、枠を正方形に固定して、丸く見せる（アバター向け）。値は四角のままなので、丸く切るのは、見せる側でする。`rotate`・`flip`・`fields` を `false` にすると、そのボタンや欄を出さない。',
    exampleTitle: 'プロフィール画像',
    exampleDescription: '反転のボタンと数値の欄を外した、小さな構え。',
  },
  adjust: {
    title: '色の調整',
    intro:
      '`ImageAdjustPanel` は、明るさ・コントラスト・彩度・色温度・色かぶり・フェード・セピアのスライダーを並べる。値（`ImageAdjustments`）は、どれも 0 が「変えない」。`ImagePreview` の `adjustments` に渡すと、画素を作り直さずに、その場で見せる。`controls` で、出すスライダーと順を決める。',
    exampleTitle: 'スライダーで調整して書き出す',
    exampleDescription: 'スライダーを動かすと、上の絵がすぐに変わる。「調整して書き出す」を押すと、同じ調整を掛けた絵が下に出る。',
  },
  filters: {
    title: 'フィルター',
    intro:
      '`ImageFilterPicker` は、編集している絵を小さく並べて、それぞれにフィルターを掛けて見せる。フィルター（`ImageFilter`）は、調整の組に名前を付けたもの。組み込みの 7 つ（`IMAGE_FILTERS`）に、自分のフィルターを足せる。',
    exampleTitle: 'フィルターを選ぶ',
    exampleDescription: '組み込みの 7 つに、「夕暮れ」を足している。',
  },
  histogram: {
    title: 'ヒストグラム',
    intro:
      '`ImageHistogram` は、明るさの分布を描く。横が暗い（左）〜明るい（右）、縦がその明るさの画素の多さ。数えるのは `readImageHistogram` で、編集を掛けた後の絵で数える。',
    exampleTitle: '分布を見ながら調整する',
    exampleDescription: '明るさを上げると山が右へ寄り、コントラストを上げると山が左右へ広がる。',
  },
  render: {
    title: '書き出し',
    body: [
      '`renderImage(source, options)` は、切り抜き・回転・反転・色の調整・フィルターを画素に適用して、`Blob` を返す。`source` には、URL・`File`（`Blob`）・`img`・`canvas`・`ImageBitmap` を渡せる。',
      '`type` と `quality` で形式を、`maxSize` で長い辺の上限を決める。JPEG は透けを持てないので、地を白で埋める（`background` で替えられる）。',
      '色の調整とフィルターは、画面（`ImagePreview`・`ImageCropper`）と書き出しで、同じ式を使う。見えているものが、そのまま書き出される。',
      '別のオリジンの絵は、CORS で読めるものだけを書き出せる。`ImageCropper`・`ImagePreview` に同じ絵を見せるときは、`crossOrigin` を渡す。',
      'サーバーで編集するなら、`cropPixels(crop, 幅, 高さ)` で画素の範囲（回して反転した後の絵の左上から）を、`imageColorMatrix(adjustments, filter)` で色の行列（3 行 × 4 列。色は 0〜1）を得て送る。',
    ],
  },
  keys: {
    title: 'キー操作',
    intro: '枠とつまみは、どれもボタン。Tab で移り、矢印キーで動かす。調整のスライダーとフィルターは、ネイティブの range と radio。',
    tableCaption: '写真の編集のキー操作',
    head: { part: '所', key: 'キー', action: '動き' },
    rows: [
      { part: '枠', key: '矢印', action: '枠を、絵の 1% ずつ動かす' },
      { part: '角と辺のつまみ', key: '矢印', action: 'その角・辺を、絵の 1% ずつ動かす' },
      { part: '枠とつまみ', key: 'Shift + 矢印', action: '10% ずつ動かす' },
      { part: '数値の欄', key: '↑ / ↓', action: '1 画素ずつ変える' },
      { part: '調整のスライダー', key: '矢印', action: '1 ずつ変える' },
      { part: '調整のスライダー', key: 'Home / End', action: '端の値にする' },
      { part: 'フィルター', key: '矢印', action: '隣のフィルターへ移って、選ぶ' },
    ],
  },
  behavior: {
    title: '作りの考え方',
    body: [
      '枠とつまみは、掴んで引ける。引かずに操作する手段として、位置と大きさの数値の欄を持つ（WCAG 2.5.7）。欄を消すなら（`fields={false}`）、代わりの手段を用意する。',
      '枠の外は暗くして、切り抜いた後に残る所を見せる。引いている間と、フォーカスがある間は、三分割の線を出す。',
      'つまみの当たりは 48px で、角と辺の上に中心を置く。印は枠の内側に描くので、絵の端でもフォーカスの輪が切れない。',
      '`aspect` を渡している間は、つまみは角の 4 つだけになる。比率を替えると、その比率で絵に収まる最大の枠を、中央に置く。',
      '回すと、枠も一緒に回って、同じ所を切り抜いたままにする。比率を固定している間は、回した後の向きで、比率に合う最大の枠に直す（正方形は、そのまま）。',
      '反転は、見えている向きで左右・上下を返す。',
      'キーやボタンで変えた後は、範囲の位置と大きさ（画素）を読み上げる。',
      '値が比率や絵の範囲に合わないとき（初めの値・`aspect` を替えたとき）は、合う値に直して `onValueChange` で知らせる。',
      '絵が読めるまでは、枠も数値の欄も出さない（画素数が分からないと、比率を計算できない）。',
      '色の調整は、どれも 1 画素ごとの一次式（色の行列）で表せるものだけにしてある。画面では SVG のフィルター、書き出しでは画素の計算で、同じ行列を掛ける。',
      '掛ける順は、フィルター → 調整。調整の中は、セピア → 彩度 → 色温度と色かぶり → コントラスト → 明るさ → フェード。',
      '両端（±100）でも、絵が残る強さにしてある（明るさとコントラストは、0.5〜1.5 倍）。',
      '0 を中心にしたスライダーは、0 から値までを塗る（`Modal.Slider` の `origin`）。',
      '選んでいるフィルターは、色のほかに、印と名前の太さでも示す。',
      'ヒストグラムは、絵として読ませて、暗い所・中間・明るい所の割合を説明に添える。真っ黒・真っ白に潰れた画素の山（両端）は、縦の目盛りに入れない。',
      '`ImageCropper` にも `adjustments` と `filter` を渡せる（調整した色のまま、切り抜きを決められる）。',
    ],
  },
  codeCaption: '使い方',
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
  label="プロフィール画像の切り抜き"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
  adjustments={adjustments}
  filter={filter}
/>
<ImageFilterPicker label="フィルター" src={url} onValueChange={(_id, next) => setFilter(next)} />
<ImageAdjustPanel label="色の調整" onValueChange={setAdjustments} />

// 編集した絵を、JPEG で書き出す（長い辺は 512 画素まで）
const blob = await renderImage(file, { crop, adjustments, filter, type: 'image/jpeg', quality: 0.9, maxSize: 512 });`,
  a11yCaption: '写真の編集の部品の仕様',
};
