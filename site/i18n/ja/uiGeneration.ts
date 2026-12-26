export default {
  lead: '生成 AI の制作画面のための部品。頼んだ生成の待ち行列と、でき上がった絵を並べるサムネイルの一覧。どちらも、中身は利用側が持つ。部品は生成せず、描くことと、押した・消えたときの後始末だけをする。',
  queue: {
    title: '生成の待ち行列',
    intro: '`GenerationQueue` は、頼んだ生成を 1 行ずつ並べ、残りと失敗の数を読み上げの領域に書く。行の作りは `UploadList` と同じで、段階（`status`）と進み具合（`progress`。0〜1）を渡す。',
    exampleTitle: '3 つ頼む',
    exampleDescription: '1 つずつ順に進み、2 つ目は途中で失敗する。失敗した行は「もう一度」でやり直す。「×」は、待っている行と作っている行ではやめる、済んだ行では取り除く。',
    notes: [
      '行の名前（`name`）は、ボタンの名前にも入る（「夜の港 の生成をやめる」）。プロンプトをそのまま入れず、冒頭や題のように短くする。',
      '進み具合が分からない間は `progress` を渡さない。線は「どれだけ進んだか分からない」動きになり、段階を言葉で書く。',
      'まとめは「残り 2 件、1 件が失敗」のように、まだ終わっていない数を言う。済んだ行を残すか、結果の一覧へ移して行を消すかは、利用側が決める。',
      '空の一覧でも、読み上げの領域は置いたままにする。待ち行列が出たり消えたりする画面では、部品を外さずに、空の `items` を渡す（後から足した領域は、読まれないことがある）。',
    ],
  },
  thumbnails: {
    title: 'サムネイルの一覧',
    intro: '`ThumbnailGrid` は、絵を器の幅に合わせた升目に並べる。生成した絵のほか、写真の置き場や、素材の一覧にも使える。`onOpen` を渡すと絵がボタンになり、押した絵の番号が届く。',
    exampleTitle: '絵を開く・消す',
    exampleDescription: '絵を押すと、ビューアがその絵から開く。「削除」を押すと升が消え、フォーカスは同じ位置に来た絵へ移る。',
    notes: [
      '絵のボタンの名前は `alt`。何の絵かが分かる文にする（「絵 1」にしない）。',
      '説明（`caption`）と操作（`actions`）は、絵の下に置く。絵の上に重ねて、ポインターを載せたときだけ出す作りにはしていない（指やキーボードでは、見つけにくい）。',
      '操作のボタンは、名前にどの絵のことかを入れる。見えている字が同じ「削除」でも、`aria-label` で「「集合の全体」を削除」のように分ける。',
      '操作を押した絵が一覧から消えたら、フォーカスを同じ位置に来た絵へ移す（升が無くなれば、一覧そのものへ）。確認のダイアログを挟むときは、ダイアログの側で、閉じた後の行き先を決める。',
      '升の比率は `ratio`（既定は正方形）。比率の違う絵は、既定では升を埋めて端を切る（`fit="cover"`）。全体を見せたいとき（生成した絵の見比べ）は `fit="contain"`。',
      '画面の外の絵は、近づくまで読み込まない（`loading="lazy"`）。',
    ],
  },
  choose: {
    title: 'どれを使うか',
    tableCaption: '進み具合を見せる部品と、絵を並べる部品の使い分け',
    head: { part: '部品', when: '使う場面' },
    rows: [
      { part: 'GenerationQueue', when: '頼んだ生成（時間のかかる処理）の、1 件ずつの進み具合を見せる所' },
      { part: 'UploadList', when: '選んだファイルを送っている間の、進み具合を見せる所' },
      { part: 'ThumbnailGrid', when: '絵を升目に並べて、開く・絵ごとに操作する所（生成の結果・写真の置き場）' },
      { part: 'ImageViewer', when: '1 枚を大きく見て、拡大し、前後へ送る所（サムネイルを押した先）' },
      { part: 'ProductGrid', when: '商品のように、絵に名前・値段・リンクが付く所' },
    ],
  },
  codeCaption: '使い方',
  code: `import { Button, GenerationQueue, ImageViewer, ThumbnailGrid } from '@genelab/gassan';

<GenerationQueue
  items={jobs} // [{ id, name: '夜の港', detail: '4 枚', status: 'running', progress: 0.3 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>

<ThumbnailGrid
  label="生成した絵"
  items={images} // [{ id, src, alt, caption: 'シード 1201' }, ...]
  fit="contain"
  onOpen={setViewing} // 押した絵の番号
  actions={(image) => (
    <Button size="sm" aria-label={\`「\${image.alt}」を削除\`} onClick={() => remove(image.id)}>
      削除
    </Button>
  )}
/>
<ImageViewer open={viewing !== null} onOpenChange={() => setViewing(null)} label="生成した絵" images={images} index={viewing ?? 0} onIndexChange={setViewing} />`,
  a11yCaption: '生成の待ち行列とサムネイルの一覧の振る舞い',
};
