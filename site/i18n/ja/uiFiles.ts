export default {
  lead: 'ファイルとフォルダを並べる一覧と、送っている途中のファイルの一覧。ファイルの管理・添付・素材の置き場に使う。項目も進み具合も利用側が持ち、部品は描くことと、押した・選んだ・落としたの知らせだけをする。',
  browser: {
    title: 'ファイルの一覧',
    intro: 'FileBrowser は、渡した項目（items）を、表（view="list"）か格子（view="grid"）で並べる。フォルダはいつも先に並び、その中は名前の順。表では列の見出しを押して並べ替える。',
    exampleTitle: '資料のファイル',
    exampleDescription: '表示を切り替えても、選んだ項目と並びは同じ。名前を押すと開き、「…」から項目ごとの操作を選ぶ。パソコンのファイルを一覧の上へ引くと、受け皿が重なる。',
    notes: [
      '名前は onOpen を呼ぶボタンになる。フォルダだけ開けるようにするなら、canOpen でファイルを外す（押しても何も起きないボタンは作らない）。',
      '項目ごとの操作は itemActions で返す。「…」のメニューに並ぶので、右クリックでしか届かない操作にならない。選んだ項目にまとめて掛ける操作は bulkActions に渡す。',
      'onDropFiles を渡すと、ファイルを引いている間だけ受け皿が重なる。落とす操作はキーボードではできないので、同じことをするボタン（「アップロード」）を必ず別に置く。',
      '長い名前は 1 行のまま「…」で切る。大きさは言語に合わせた単位で、日時は SiteProvider の時間帯で書く。',
      'サムネイル（thumbnail）は格子の表示でだけ出る。飾りとして扱い、項目の名前はファイルの名前のままにする。',
    ],
  },
  uploads: {
    title: 'アップロードの一覧',
    intro: 'UploadList は、送っているファイルを 1 行ずつ並べ、全体の進み具合を読み上げの領域に書く。送るのは利用側で、部品には段階（status）と進み具合（progress。0〜1）を渡す。',
    exampleTitle: '送っている途中',
    exampleDescription: '3 つのうち 1 つは途中で失敗する。失敗した行は「もう一度」でやり直す。「×」は、待っているファイルと送っているファイルではやめる、済んだ行では取り除く。',
    notes: [
      '進み具合が分からない間は progress を渡さない。線は「どれだけ進んだか分からない」動きになり、段階を言葉で書く。',
      '「やめる」「取り除く」を押すと、その行かボタンが消える。フォーカスは同じ位置の行へ移り、行が無くなれば一覧そのものへ移る。',
      'ファイルを選ぶ所は、フォームの欄なら FileDrop、一覧なら FileBrowser の受け皿とボタン。UploadList は、選んだ後の進み具合だけを受け持つ。',
    ],
  },
  choose: {
    title: 'どれを使うか',
    tableCaption: 'ファイルを扱う部品の使い分け',
    head: { part: '部品', when: '使う場面' },
    rows: [
      { part: 'FileBrowser', when: 'ファイルとフォルダを並べて、開く・選ぶ・操作する所（ファイルの管理・素材の置き場）' },
      { part: 'UploadList', when: '選んだファイルを送っている間、1 つずつの進み具合を見せる所' },
      { part: 'FileDrop', when: 'フォームの欄として、ファイルを選んでもらう所（添付・画像の登録）' },
      { part: 'TreeView', when: 'フォルダの入れ子を、開いたり閉じたりしながらたどる所（横の柱の案内）' },
      { part: 'DataTable', when: 'ファイルではない記録の表（顧客・注文）' },
    ],
  },
  codeCaption: '使い方',
  code: `import { Button, FileBrowser, UploadList } from '@genelab/gassan';

<FileBrowser
  label="資料のファイル"
  items={items} // [{ id, name, kind: 'folder' }, { id, name, size, modified, type }, ...]
  view={view} // 'list' か 'grid'
  onOpen={(item) => (item.kind === 'folder' ? openFolder(item.id) : openFile(item))}
  selectable
  selected={selected}
  onSelectedChange={setSelected}
  bulkActions={(ids) => <Button size="sm" onClick={() => move(ids)}>移動</Button>}
  itemActions={(item) => [
    { value: 'rename', label: '名前を変更', onSelect: () => rename(item) },
    { value: 'delete', label: '削除', tone: 'danger', onSelect: () => remove(item) },
  ]}
  onDropFiles={upload}
/>

<UploadList
  items={uploads} // [{ id, name, size, status: 'uploading', progress: 0.45 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>`,
  a11yCaption: 'ファイルの一覧とアップロードの一覧の振る舞い',
};
