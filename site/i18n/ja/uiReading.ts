export default {
  lead: 'TableOfContents・ArticleCard・ArticleGrid は、読むページの部品。記事やドキュメントの目次、トップページの「新しい記事」、製品のページの「関連する記事」のように、文章へ案内する所で使う。ページごと用意したものは、テンプレートの「記事とドキュメント」にある。',
  toc: {
    title: '目次',
    intro:
      '`TableOfContents` は、ページの中の見出しへのリンクを並べた案内。見出しの id と文を、本文に出てくる順に `items` で渡す。`level: 3` の項目は、前の項目の下に入る。いま読んでいる節は、地の色と太さで示す。置く場所（横に付いてこさせる・本文の上に置く）は、利用側の器が決める。',
    exampleTitle: '本文と目次',
    exampleDescription: '右（狭ければ下）の本文を送ると、目次のいまの節が移る。目次のリンクを押すと、その見出しへ移る。',
  },
  card: {
    title: '記事のカードと並び',
    intro:
      '`ArticleCard` は、絵・カテゴリー・題・抜き出し・書いた人・公開日・読む時間を 1 枚にまとめる。`ArticleGrid` に入れると、器の幅に入るだけの列に並ぶ。`orientation="horizontal"` のカードは、自分の幅が広ければ絵を横に置く。',
    exampleTitle: '記事のカードの並び',
    exampleDescription: '1 本目は横向き。下の 3 本は、器の幅に入るだけの列に並ぶ。カードのどこを押しても、記事へ移る。',
  },
  behavior: {
    title: '作りの考え方',
    body: [
      '目次は、名前のある案内（`nav`）。名前は、目次の見出し（既定は「このページの内容」）から付く。',
      'いま読んでいる節は、上の線（画面の上から 3 分の 1。200px まで）を越えた最後の見出しで決める。末尾まで送ったら、最後の見出しにする。短い節は、線まで上がれないことがあるため。',
      '本文が、ページではなく器の中で送られるとき（アプリの枠の中の本文など）は、線を器の上の端から測る。',
      '目次のリンクを押すと、見出しへ送って、フォーカスも見出しへ移す。キーボードや読み上げで、続きをそこから読める。押した節は、利用者が自分で送り始めるまで、いまの節として示したままにする。',
      'いまの節のリンクには `aria-current="location"` が付く。色だけに頼らず、太さでも示す。',
      '記事のカードのリンクは、題だけに置いている。当たりはカードいっぱいに広げてあるので、絵や抜き出しを押しても移れる。Tab の止まり先は、カード 1 枚につき 1 つ。',
      '公開日は `time` 要素で書く。`\'2026-12-01\'` のような日付だけの文字列は、時間帯で前後の日にずれないよう、そのままの日として書く。',
      '抜き出しは 3 行で切る。絵は、比率（`ratio`。既定は 16:9）で場所を先に取るので、読み込みで並びが動かない。',
      'ルーターのリンク（Next.js の `Link` など）でページを送るときは、`ArticleCard` の `renderLink` で描き方を渡す。',
    ],
  },
  codeCaption: '使い方',
  code: `import { ArticleCard, ArticleGrid, TableOfContents } from '@genelab/gassan';

<TableOfContents
  items={[
    { id: 'install', title: 'インストール' },
    { id: 'package', title: 'パッケージで入れる', level: 3 },
    { id: 'usage', title: '使い方' },
  ]}
/>

<ArticleGrid aria-label="新しい記事">
  {articles.map((article) => (
    <ArticleCard
      key={article.href}
      title={article.title}
      href={article.href}
      image={{ src: article.cover, alt: '' }}
      category={article.category}
      excerpt={article.excerpt}
      author={article.author}
      date={article.published}
      readingMinutes={article.minutes}
    />
  ))}
</ArticleGrid>`,
  a11yCaption: '目次と記事のカードの振る舞い',
};
