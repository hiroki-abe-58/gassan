export default {
  lead: '記事の一覧・記事・ドキュメント。ブログやお知らせ、製品の説明書のように、文章を読ませるページの 3 枚を用意した。記事のデータ、本文、ページ分けは利用側に残し、ページは並べ方と、本文の読みやすい幅、目次と前後の案内を受け持つ。ヘッダとフッタは、サイトの枠（SiteLayout）が描く。',
  list: {
    title: '記事の一覧',
    variants: { first: '最初のページ', empty: '記事が無いとき' },
    intro:
      '見出しの下に、カテゴリーの案内と、記事のカードを並べる。カードの見出しは `h2` で、題のリンクの当たりをカードいっぱいに広げてある。`featured` に渡した 1 本は、広い器では絵を横に置いて大きく出す（最初のページでだけ渡す）。ページ分けは利用側（サーバー）で行い、`getPageHref` を渡すと、ページ送りをリンクで出す（一覧のページは、アドレスで持つ）。カテゴリーは「すべて」も含めて利用側が渡し、いま見ているものを `currentCategory` で示す。',
    code: `import { ArticleListPage } from '@genelab/gassan';

export function Blog({ articles, featured, page, pageCount }) {
  return (
    <ArticleListPage
      description="部品の設計と、作りながら分かったこと。"
      articles={articles}
      featured={page === 1 ? featured : undefined}
      categories={[
        { label: 'すべて', href: '/blog' },
        { label: '設計', href: '/blog/category/design' },
        { label: 'フォーム', href: '/blog/category/forms' },
      ]}
      currentCategory="/blog"
      page={page}
      pageCount={pageCount}
      getPageHref={(n) => (n === 1 ? '/blog' : \`/blog?page=\${n}\`)}
      feedHref="/blog/feed.xml"
    />
  );
}`,
  },
  article: {
    title: '記事',
    variants: { long: '目次のある記事', short: '短い記事' },
    intro:
      '題・リード・書いた人・公開日と更新日・読む時間・絵のあとに、本文を読みやすい行の長さ（46rem）で置く。本文は `children` で、見出しは `h2` から始める。`toc` に本文の見出しを渡すと目次（`TableOfContents`）が出て、広い器では本文の横に付いてくる。いま読んでいる節は、目次の中で `aria-current="location"` になる。本文の後には、タグ、書いた人の紹介（`author.bio` を渡したとき）、前後の記事、関連する記事を置く。',
    code: `import { ArticlePage } from '@genelab/gassan';

export function Post({ post }) {
  return (
    <ArticlePage
      title={post.title}
      description={post.lead}
      category={{ label: '設計', href: '/blog/category/design' }}
      author={{ name: '佐藤 あおい', href: '/authors/sato', bio: 'デザインエンジニア。' }}
      published="2026-12-01"
      updated="2026-12-10"
      readingMinutes={5}
      cover={{ src: post.cover, alt: '', caption: '同じ幅の列に並べた、時刻の枠' }}
      toc={post.headings}
      tags={[{ label: '予約', href: '/blog/tag/booking' }]}
      previous={post.previous}
      next={post.next}
      related={post.related}
    >
      {post.body}
    </ArticlePage>
  );
}`,
  },
  outline: {
    title: '本文から目次を作る',
    intro:
      '本文が `RichTextEditor` で書いた HTML（や、CMS から来た HTML）なら、`richTextOutline` が見出し（`h2`・`h3`）を出てくる順に返す。同じ `idPrefix` を `RichTextContent` の `headingIdPrefix` に渡すと、見出しに同じ id が付き、目次から移れるようになる。id は出てくる順の番号で作るので、同じ文の見出しが 2 つあっても重ならない。自分で書いた本文（MDX など）なら、見出しに id を付けて、`toc` に `{ id, title, level }` を並べる。',
    code: `import { ArticlePage, RichTextContent, richTextOutline } from '@genelab/gassan';

export function Post({ post }) {
  // [{ id: 'sec-1', title: '枠を消さない', level: 2 }, …]
  const toc = richTextOutline(post.html, { idPrefix: 'sec' });

  return (
    <ArticlePage title={post.title} toc={toc}>
      <RichTextContent html={post.html} headingIdPrefix="sec" />
    </ArticlePage>
  );
}`,
  },
  docs: {
    title: 'ドキュメント',
    intro:
      '横にページの一覧、真ん中に本文、広い器では右に目次を置く。`nav` にまとまりごとのページを渡し、`href` でいまのページを示すと、パンくずと前後のページは、案内の並びから作る（`previous`・`next` で差し替えられ、`null` で出さない）。器が狭いときは、横の案内を畳んで「ページの一覧」のボタンから横の面で開く。`updated` と `editHref` を渡すと、本文の後に最終更新日と「このページを編集する」を出す。',
    code: `import { DocsPage } from '@genelab/gassan';

const nav = [
  { title: 'はじめに', items: [
    { label: '概要', href: '/docs' },
    { label: 'インストール', href: '/docs/install' },
  ] },
  { title: 'ガイド', items: [
    { label: 'フォーム', href: '/docs/forms', items: [
      { label: '検証', href: '/docs/forms/validation' },
    ] },
  ] },
];

export function Doc({ doc }) {
  return (
    <DocsPage
      title={doc.title}
      description={doc.description}
      nav={nav}
      href={doc.href}
      toc={doc.headings}
      updated={doc.updated}
      editHref={\`https://example.com/edit/\${doc.file}\`}
    >
      {doc.body}
    </DocsPage>
  );
}`,
  },
  a11yCaption: '記事の一覧・記事・ドキュメントの仕様',
  samples: {
    blog: {
      description: '部品の設計と、作りながら分かったこと。',
      categories: { all: 'すべて', design: '設計', forms: 'フォーム', a11y: 'アクセシビリティ' },
      authors: { sato: '佐藤 あおい', mori: '森 はると' },
      articles: {
        slots: { title: '埋まった予約の枠を、消さずに見せる', excerpt: '埋まっている枠を消すと、ほかの枠の位置が動く。押そうとした枠が、指の下で別の時刻に変わる。取り消し線で残すことにした理由を書く。' },
        birthDate: { title: '生年月日の欄を、3 つに分ける理由', excerpt: '生年月日は、カレンダーで選ばせない。何十年も前の月まで戻るより、数字を打つ方が早い。' },
        close: { title: 'モーダルの閉じ方を数える', excerpt: 'Esc、スクリム、閉じるボタン、戻るボタン。4 つの道のどれを残すかは、窓の種類で決まる。' },
        toast: { title: 'トーストは、消える前に読めるか', excerpt: '文字の数から、出しておく時間を決める。読み上げが終わる前に消えないようにする。' },
        lineBreak: { title: '日本語の折り返しを、文節で決める', excerpt: '「ご注文ありがとうござ / います」で折れないようにするために、やったこと。' },
        contrast: { title: 'アクセントの色を変えても、読めるままにする', excerpt: 'ブランドの色を 1 つ渡すだけで、文字と地の差が保たれるようにした。' },
        table: { title: '表の列を、器の幅で畳む', excerpt: '画面の幅ではなく、表を置いた場所の幅で形を変える。' },
      },
    },
    post: {
      lead: '埋まっている枠を消すと、ほかの枠の位置が動く。押そうとした枠が、指の下で別の時刻に変わる。',
      caption: '同じ幅の列に並べた、時刻の枠',
      bio: 'デザインエンジニア。フォームと予約まわりの設計を担当している。',
      tags: { booking: '予約', a11y: 'アクセシビリティ', forms: 'フォーム' },
      html: '<p>予約のページを作るとき、最初に決めるのは「空いていない枠をどう見せるか」だ。消してしまえば画面はすっきりするが、失うものがある。</p><h2>枠を消さない</h2><p>埋まった枠を消すと、残った枠が前へ詰まる。空きを確かめ直すたびに並びが変わるので、<strong>押そうとした枠が、指の下で別の時刻に変わる</strong>ことがある。</p><p>そこで、枠は渡された順のまま並べ、埋まっている枠は押せない状態で残すことにした。</p><h3>取り消し線で伝える</h3><p>押せない枠は、色を薄くするだけでなく、時刻に取り消し線を引く。色の見分けに頼らないためだ。</p><h3>読み上げでも同じに</h3><p>枠はどれもラジオボタンなので、埋まっている枠は「選べない」と読まれる。空きの数は、枠の上の 1 行で伝える。</p><h2>日を変えたら、時刻を外す</h2><p>日を変えると、枠の並びが変わる。前の日に選んだ時刻を残すと、空いていない時刻のまま送ってしまうことがある。</p><ul><li>日を変えたら、選んでいた時刻は外す</li><li>選んだ後に埋まった枠は、選んでいない扱いにする</li></ul><h2>空きが無い日</h2><p>空きが 1 つも無い日でも、枠は消さない。「この日に空きはありません」と書いた上で、全部の枠を押せない状態で見せる。</p><h2>まとめ</h2><p>枠の位置を動かさないこと、色だけで伝えないこと、選んだ時刻を古いまま残さないこと。この 3 つを守れば、予約は落ち着いて選べる。</p>',
    },
    docs: {
      sections: { start: 'はじめに', guides: 'ガイド', reference: 'リファレンス' },
      pages: {
        overview: '概要',
        install: 'インストール',
        firstScreen: '最初の画面',
        theme: 'テーマ',
        forms: 'フォーム',
        validation: '検証',
        submit: '送信の流れ',
        i18n: '多言語',
        components: '部品の一覧',
        changelog: '更新履歴',
      },
      description: 'パッケージを入れて、スタイルを読み込み、最初の部品を画面に出すまで。',
      headings: { requirements: '必要なもの', install: 'パッケージを入れる', styles: 'スタイルを読み込む', templates: 'テンプレートを使うとき', check: '動くことを確かめる', next: '次に読むもの' },
      body: {
        requirements: 'React 18.2 以上が要る。ほかの依存は無い。',
        install: 'パッケージマネージャで入れる。',
        styles: 'アプリの入口で、スタイルを 1 度だけ読み込む。',
        templates: 'ページのテンプレートを使うなら、テンプレートのスタイルも読み込む。使わないなら要らない。',
        check: 'ボタンを 1 つ置いて、画面に出ることを確かめる。',
        checkNote: 'ボタンが枠と余白を持って出ていれば、スタイルは読み込めている。',
        next: '次は「最初の画面」で、ページの枠とフォームを組み立てる。色を変えるなら「テーマ」を読む。',
      },
      placeholder: 'このページは見本なので、本文はありません。本文の例は「インストール」のページにあります。',
    },
  },
};
