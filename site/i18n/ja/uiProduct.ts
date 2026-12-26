export default {
  lead: 'Price・RatingStars・ProductCard・ProductGrid・RadioCards は、ものを売る画面の部品。商品の一覧、商品のページ、プランや配送の方法を選ぶ欄のように、値段と選択肢を見せる画面で使う。',
  price: {
    title: '価格と評価',
    intro:
      '`Price` は金額を、`RatingStars` は評価の平均を見せる。どちらも見せるだけの部品で、押せない。評価を入力してもらう欄には、`Modal.Rating` を使う。',
    exampleTitle: '価格と星',
    exampleDescription: '値引きの前の金額は、取り消し線で添える。読み上げでは「現在の価格」「通常価格」と言い分ける。',
  },
  card: {
    title: '商品のカードと並び',
    intro:
      '`ProductCard` は、絵・印・名前・評価・価格を 1 枚にまとめる。`ProductGrid` に入れると、器の幅に合わせて 2〜4 列に並ぶ。印には `Badge`、評価には `RatingStars`、価格には `Price` を渡す。',
    exampleTitle: '商品の並び',
    exampleDescription: 'カードのどこを押しても、商品のページへ移る。最後のカードの「カートに入れる」は、カードの中の操作として押せる。',
  },
  tiles: {
    title: 'カードの形の選択肢',
    intro:
      '`RadioCards` は、1 つだけ選ぶ選択肢を、面の形で並べる。配送の方法やプランのように、名前のほかに補足や値段を見せたいときは面の形、色やサイズのような短い語には `variant="chip"` が向く。束の名前は `Modal.Fieldset` で付ける。',
    exampleTitle: '配送の方法・色・サイズ',
    exampleDescription: '面のどこを押しても選べる。キーでは、Tab で束に入り、矢印で選択肢を移る。',
  },
  seats: {
    title: '座席の指定',
    intro: '`SeatMap` は、映画館・ホール・乗り物の席を、並びのまま見せて選ぶ。',
    exampleTitle: '映画館の席を、4 席まで選ぶ',
    exampleDescription: '色の違いは料金の区分。斜めの線の席は埋まっている。4 席を選んだ後にほかの席を押すと、選べる数の上限を知らせる。',
    notes: [
      '行（`rows`）ごとに、席を手前から並べて渡す。`null` は通路で、場所だけを取る。席の中に出るのは番号（`label`）で、読み上げは、行の名前と合わせて「A 列 3 番」になる。',
      '選んでいる席は、id の配列（`value`）。合計の金額や、選んだ席の一覧は、この配列から利用側で作る。',
      '埋まっている席（`taken`）は、消さずに残す。どこが空いているかは、周りの埋まり方と合わせて見るものだから。キーでも移れて、埋まっていると読み上げる。',
      '`max` は、選べる数の上限。上限のときにほかの席を押すと、選ばずに知らせる。`max` が 1 のときは、押した席に選び替える。',
      '区分（`zones`）は、料金や等級の違い。席の色と凡例に出る。色だけに頼らないよう、指している席の区分を下に字で出し、読み上げにも含める。',
      'キーでは、矢印で隣の席へ（通路は飛ばす）、Home と End で行の端へ、Ctrl + Home と Ctrl + End で表の端へ移り、Space か Enter で選ぶ・外す。Tab で止まるのは 1 席だけ。',
      '広い表は、器の中で横に送る。席を縮めると押せなくなるので、縮めない。席の大きさは `--g-seat-size`（既定 2rem）で変えられる。',
      '選んでいる間に、ほかの人が席を取ることがある。席の空きを取り直して `taken` を渡し直し、選んでいた席が埋まったら `value` から外して知らせるのは、利用側の責任。確保の時間に限りがあるなら、`Countdown` と組み合わせる。',
    ],
    code: "import { SeatMap } from '@genelab/gassan';\n\n<SeatMap\n  label=\"座席\"\n  front=\"スクリーン\"\n  rows={[\n    { label: 'A', seats: [{ id: 'A-1', label: '1' }, { id: 'A-2', label: '2', taken: true }, null, { id: 'A-3', label: '3' }] },\n  ]}\n  max={4}\n  value={seats}\n  onValueChange={setSeats}\n/>",
  },
  behavior: {
    title: '作りの考え方',
    body: [
      '金額の書き方は、文言の言語と通貨から決まる。桁の区切り・通貨の印・小数の桁を、自分で組み立てなくてよい。',
      '値引きは、色ではなく、太さと取り消し線で示す。取り消し線は読み上げられないので、どちらがいまの価格かを、見えない文で言い分けている。',
      '星は、全体で 1 つの絵として読まれる。「5段階中4.2（128件の評価）」のように、段階・評価・評価の数を 1 文で伝える。',
      '星の塗りは、評価の割合の幅で決まる。4.2 なら 5 つのうち 84% が塗られ、半分や 4 分の 1 に丸めない。',
      '商品のカードのリンクは、名前だけに置いている。当たりはカードいっぱいに広げてあるので、絵や価格を押しても移れる。Tab の止まり先は、カード 1 枚につき 1 つ。',
      '絵は、画面に近づいてから読み込む。比率（`ratio`）で場所を先に取るので、読み込みで並びが動かない。',
      '選択肢のカードの中身は、ブラウザのラジオボタン。矢印での移動、フォームでの送信、必須の確かめは、ブラウザがそのまま行う。',
      '選んだ面は、枠の太さとチェックの印で示す。印の場所は初めから取ってあるので、選んでも中の文字は動かない。',
      '色の見本は飾りで、読み上げられない。色の名前は、必ず `label` に書く。',
      'ルーターのリンク（Next.js の `Link` など）でページを送るときは、`ProductCard` の `renderLink` で描き方を渡す。',
    ],
  },
  codeCaption: '使い方',
  code: "import { Badge, Modal, Price, ProductCard, ProductGrid, RadioCards, RatingStars } from '@genelab/gassan';\n\n<ProductGrid aria-label=\"新しく入った商品\">\n  {products.map((product) => (\n    <ProductCard\n      key={product.id}\n      name={product.name}\n      href={`/products/${product.id}`}\n      image={{ src: product.image, alt: '' }}\n      badges={product.isNew ? <Badge tone=\"accent\">新着</Badge> : undefined}\n      rating={<RatingStars value={product.rating} count={product.reviews} size=\"sm\" />}\n      price={<Price amount={product.price} compareAt={product.listPrice} note=\"税込\" size=\"sm\" />}\n    />\n  ))}\n</ProductGrid>\n\n<Modal.Fieldset label=\"配送の方法\" required>\n  <RadioCards\n    name=\"shipping\"\n    value={shipping}\n    onValueChange={setShipping}\n    options={[\n      { value: 'standard', label: '通常の配送', description: '3〜5 日でお届け', end: '¥500' },\n      { value: 'express', label: 'お急ぎの配送', description: '明日の午前にお届け', end: '¥900' },\n    ]}\n  />\n</Modal.Fieldset>",
  a11yCaption: '商品を見せる部品の振る舞い',
};
