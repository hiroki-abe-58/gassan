export default {
  lead: 'ImageCropper は、絵の上の枠で、切り抜く範囲を決める部品。90 度ずつの回転と、左右・上下の反転も持つ。切り抜いた絵は renderImage で書き出す（Canvas 2D。依存は足していない）。サーバーで切り抜くなら、cropPixels で画素の範囲を得る。',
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
  render: {
    title: '書き出し',
    body: [
      '`renderImage(source, options)` は、切り抜き・回転・反転を画素に適用して、`Blob` を返す。`source` には、URL・`File`（`Blob`）・`img`・`canvas`・`ImageBitmap` を渡せる。',
      '`type` と `quality` で形式を、`maxSize` で長い辺の上限を決める。JPEG は透けを持てないので、地を白で埋める（`background` で替えられる）。',
      '別のオリジンの絵は、CORS で読めるものだけを書き出せる。`ImageCropper` に同じ絵を見せるときは、`crossOrigin` を渡す。',
      'サーバーで切り抜くなら、`cropPixels(crop, 幅, 高さ)` で画素の範囲（回して反転した後の絵の左上から）を得て、回転・反転と一緒に送る。',
    ],
  },
  keys: {
    title: 'キー操作',
    intro: '枠とつまみは、どれもボタン。Tab で移り、矢印キーで動かす。',
    tableCaption: '切り抜きのキー操作',
    head: { part: '所', key: 'キー', action: '動き' },
    rows: [
      { part: '枠', key: '矢印', action: '枠を、絵の 1% ずつ動かす' },
      { part: '角と辺のつまみ', key: '矢印', action: 'その角・辺を、絵の 1% ずつ動かす' },
      { part: '枠とつまみ', key: 'Shift + 矢印', action: '10% ずつ動かす' },
      { part: '数値の欄', key: '↑ / ↓', action: '1 画素ずつ変える' },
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
    ],
  },
  codeCaption: '使い方',
  code: `import { ImageCropper, renderImage, type ImageCrop } from '@genelab/gassan';

const [crop, setCrop] = useState<ImageCrop>();

<ImageCropper
  label="プロフィール画像の切り抜き"
  src={url}
  alt=""
  aspect={1}
  onValueChange={setCrop}
/>

// 切り抜いた絵を、JPEG で書き出す（長い辺は 512 画素まで）
const blob = await renderImage(file, { crop, type: 'image/jpeg', quality: 0.9, maxSize: 512 });`,
  a11yCaption: '写真の編集の部品の仕様',
};
