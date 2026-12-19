export default {
  lead: 'ファイルの管理と、CSV の取り込み。業務アプリに付いて回る「ファイルを置く・探す・片づける」と「表計算のデータをまとめて入れる」を、アプリの枠（P-12）の中に置く中身として用意した。ファイルの保存もデータの登録も利用側に残し、ページは場所と操作を渡す・流れを保つ・状態を読み上げる、だけを受け持つ。',
  manager: {
    title: 'ファイルの管理',
    intro: 'フォルダの道筋・探す欄と表示の切り替え・ファイルの一覧（U-44）・アップロードの進み具合（U-45）・使用中の容量を積んだページ。いまのフォルダは `path`（上から順のフォルダ）で、その中身は `items` で受け取る。フォルダを押すと `onNavigate` を呼ぶので、受け取って `path` と `items` を入れ替える。操作は、渡したものだけが出る。`onUpload` で「アップロード」のボタンと落とす受け皿、`onCreateFolder` で「新しいフォルダ」、`onRename` と `onDelete` で項目のメニューの「名前を変更」と「削除」。どれも失敗の文（`{ error }`）を返すと、窓の中に出して閉じない。フォルダを移ると、選んでいた項目は外れ、フォーカスは道筋のいまのフォルダへ移る。',
    code: `import { useState } from 'react';
import { FileManagerPage, type FileFolder } from '@genelab/gassan';

import { createFolder, deleteItems, renameItem, useFolder, useUploads } from './api'; // フォルダの中身を読む・変える

export function Files() {
  const [path, setPath] = useState<FileFolder[]>([]); // 上から順のフォルダ。空ならいちばん上
  const [search, setSearch] = useState('');
  const folderId = path.at(-1)?.id ?? null;
  const { items, isLoading, usage } = useFolder(folderId, search);
  const uploads = useUploads(folderId);
  return (
    <FileManagerPage
      path={path}
      onNavigate={(id) => {
        // 道筋のフォルダならそこまで戻り、一覧のフォルダなら 1 つ進む
        const index = path.findIndex((folder) => folder.id === id);
        const opened = items.find((item) => item.id === id);
        setPath(id === null ? [] : index >= 0 ? path.slice(0, index + 1) : opened ? [...path, { id, name: opened.name }] : path);
        setSearch('');
      }}
      items={items}
      loading={isLoading}
      search={search}
      onSearch={setSearch}
      onOpenFile={(item) => window.open(\`/files/\${item.id}\`)}
      onUpload={uploads.start}
      uploads={uploads.items}
      onUploadCancel={uploads.cancel}
      onUploadRetry={uploads.retry}
      onUploadRemove={uploads.remove}
      // 失敗の文を返すと、窓の中に出して閉じない
      onCreateFolder={async (name) => ((await createFolder(folderId, name)).ok ? undefined : { error: '同じ名前のフォルダがあります' })}
      onRename={(item, name) => renameItem(item.id, name)}
      onDelete={(targets) => deleteItems(targets.map((item) => item.id))}
      usage={usage} // { used, total }（バイト）
    />
  );
}`,
  },
  import: {
    title: 'CSV の取り込み',
    intro: 'ファイルを選ぶ → 列を対応づける → 内容を確かめる → 完了、の 4 段で進むページ。取り込み先の項目を `fields` で渡すと、ファイルの見出しから列を当て（`aliases` に別名を書ける）、必須の値と `validate` で行ごとに確かめる。直す所のある行は、取り込む前にファイルの行の番号で見せる。`onImport` には直す所の無い行だけを、項目の `key` を鍵にした形で渡す。サーバーで弾いた行は `failures`（渡した行の中の位置と理由）で返すと、完了の段に出る。ファイルはブラウザの中で読み、文字コード（UTF-8・Shift_JIS・UTF-16）と区切り（カンマ・タブ・セミコロン）は見分ける。',
    code: `import { ButtonLink, ImportPage, type ImportField } from '@genelab/gassan';

const FIELDS: ImportField[] = [
  { key: 'company', label: '会社名', required: true, aliases: ['会社', '社名'] },
  {
    key: 'email',
    label: 'メールアドレス',
    aliases: ['メール', 'email'],
    validate: (value) => (value === '' || /^\\S+@\\S+\\.\\S+$/.test(value) ? null : 'メールアドレスの形を確かめてください'),
  },
  { key: 'seats', label: '席数', validate: (value) => (value === '' || /^[1-9]\\d*$/.test(value) ? null : '1 以上の数を入れてください') },
];

export function ImportCustomers() {
  return (
    <ImportPage
      title="顧客を取り込む"
      fields={FIELDS}
      templateHref="/customers/template.csv"
      maxRows={5000}
      // rows は [{ company: '山田商店', email: '…', seats: '12' }, ...]。値は文字列のまま渡る
      onImport={async (rows) => {
        const result = await api.importCustomers(rows);
        if (!result.ok) return { error: '取り込めませんでした。時間をおいて、もう一度お試しください。' };
        // サーバーで弾いた行は、rows の中の位置と理由で返す
        return { imported: result.created, failures: result.rejected.map((row) => ({ index: row.index, message: row.reason })) };
      }}
      doneActions={<ButtonLink href="/customers" variant="primary">顧客の一覧へ</ButtonLink>}
    />
  );
}`,
  },
  csv: {
    title: 'CSV の読み書き',
    intro: '取り込みのページが使っている読み書きは、単体でも使える。`readCsvFile` はファイルを、`parseCsv` は文字列を、行の配列にする。`toCsv` は行の配列を CSV の文字列にする。表計算ソフトでそのまま開けるよう BOM と CRLF を付け、式に見える文字（`=` `+` `-` `@`）で始まる欄は、頭に引用符を 1 つ足して式として実行させない。',
    code: `import { parseCsv, readCsvFile, toCsv } from '@genelab/gassan';

// 読む: 引用符の中のカンマと改行を読み、区切りは 1 行目から見分ける
parseCsv('会社名,メモ\\n"高橋, 工業","1 行目\\n2 行目"');
// → [['会社名', 'メモ'], ['高橋, 工業', '1 行目\\n2 行目']]

// ファイルから読む: UTF-8 として読めなければ Shift_JIS として読む（encoding で替えられる）
const rows = await readCsvFile(file);

// 書き出す: BOM と CRLF を付け、式に見える欄は式として実行させない
const csv = toCsv([
  ['会社名', '席数'],
  ['山田商店', 12],
]);
const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));`,
  },
  samples: {
    nav: { files: 'ファイル' },
    files: {
      description: 'チームで共有するファイルです。',
      names: {
        contracts: '契約書',
        design: 'デザイン',
        estimate: '見積書_2026年度.pdf',
        minutes: '定例会の議事録.docx',
        storefront: '店舗の外観.jpg',
        sales: '売上_10月.xlsx',
        memo: 'メモ.txt',
        nda: '秘密保持契約.pdf',
        master: '基本契約書.pdf',
        logo: 'ロゴ.png',
        banner: 'バナー_秋.png',
      },
      types: { folder: 'フォルダ', pdf: 'PDF', doc: '文書', image: '画像', sheet: '表計算', text: 'テキスト', other: 'ファイル' },
      download: 'ダウンロード',
      downloaded: '「{0}」のダウンロードを始めました（見本）',
      opened: '「{0}」を開きました（見本）',
      duplicate: '同じ名前の項目があります',
      tooLarge: '20 MB を超えています',
    },
    import: {
      entry: 'CSV を取り込む',
      title: '顧客を取り込む',
      description: 'CSV ファイルから、顧客をまとめて登録します。',
      fields: { company: '会社名', email: 'メールアドレス', plan: 'プラン', seats: '席数' },
      aliases: { company: ['会社', '社名', 'company'], email: ['メール', 'email', 'e-mail'], seats: ['席', 'seats'] },
      emailInvalid: 'メールアドレスの形を確かめてください',
      planInvalid: 'Free・Pro・Business のどれかを入れてください',
      seatsInvalid: '1 以上の数を入れてください',
      duplicate: '同じ名前の会社が登録されています',
      newCompanies: ['若草商事', 'ひかり工房'],
      back: '顧客の一覧へ',
    },
  },
  a11yCaption: 'ファイルの管理と CSV の取り込みの振る舞い',
};
