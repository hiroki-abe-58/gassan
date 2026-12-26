import type ja from '../ja/reading';

export default {
  lead: '文章清單、文章與文件。為部落格、公告、產品說明書這類讓人閱讀文字的頁面，準備了 3 個頁面。文章資料、內文與分頁都留給使用端自行處理，頁面只負責排列方式、內文易讀的寬度，以及目錄與前後的導覽。頁首與頁尾由網站外框（SiteLayout）繪製。',
  list: {
    title: '文章清單',
    variants: { first: '第一頁', empty: '沒有文章時' },
    intro:
      '在標題下方排列分類導覽與文章卡片。卡片的標題是 `h2`，標題連結的可點按範圍擴大到整張卡片。傳給 `featured` 的那一篇，在較寬的容器中會把圖片放在一旁，以較大的版面顯示（只在第一頁傳入）。分頁由使用端（伺服器）進行；傳入 `getPageHref` 後，分頁會以連結輸出（清單的頁碼保存在網址中）。分類連同「全部」都由使用端傳入，目前檢視的分類以 `currentCategory` 表示。',
    code: `import { ArticleListPage } from '@genelab/gassan';

export function Blog({ articles, featured, page, pageCount }) {
  return (
    <ArticleListPage
      description="元件的設計，以及邊做邊學到的事。"
      articles={articles}
      featured={page === 1 ? featured : undefined}
      categories={[
        { label: '全部', href: '/blog' },
        { label: '設計', href: '/blog/category/design' },
        { label: '表單', href: '/blog/category/forms' },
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
    title: '文章',
    variants: { long: '有目錄的文章', short: '簡短的文章' },
    intro:
      '在標題、引言、作者、發布日期與更新日期、閱讀時間、圖片之後，以易讀的行長（46rem）放置內文。內文以 `children` 傳入，標題從 `h2` 開始。把內文的標題傳給 `toc` 後，會顯示目錄（`TableOfContents`）；容器較寬時，目錄會在內文旁邊跟隨捲動。目前閱讀的章節，在目錄中會是 `aria-current="location"`。內文之後放置標籤、作者介紹（傳入 `author.bio` 時）、上一篇與下一篇文章、相關文章。',
    code: `import { ArticlePage } from '@genelab/gassan';

export function Post({ post }) {
  return (
    <ArticlePage
      title={post.title}
      description={post.lead}
      category={{ label: '設計', href: '/blog/category/design' }}
      author={{ name: '佐藤葵', href: '/authors/sato', bio: '設計工程師。' }}
      published="2026-12-01"
      updated="2026-12-10"
      readingMinutes={5}
      cover={{ src: post.cover, alt: '', caption: '排成等寬欄的時段' }}
      toc={post.headings}
      tags={[{ label: '預約', href: '/blog/tag/booking' }]}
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
    title: '從內文產生目錄',
    intro:
      '如果內文是以 `RichTextEditor` 撰寫的 HTML（或來自 CMS 的 HTML），`richTextOutline` 會依出現的順序回傳標題（`h2`、`h3`）。把相同的 `idPrefix` 傳給 `RichTextContent` 的 `headingIdPrefix` 後，標題會加上相同的 id，就能從目錄前往。id 以出現順序的編號產生，所以即使有 2 個文字相同的標題也不會重複。如果是自己撰寫的內文（MDX 等），就替標題加上 id，並在 `toc` 中列出 `{ id, title, level }`。',
    code: `import { ArticlePage, RichTextContent, richTextOutline } from '@genelab/gassan';

export function Post({ post }) {
  // [{ id: 'sec-1', title: '不移除時段', level: 2 }, …]
  const toc = richTextOutline(post.html, { idPrefix: 'sec' });

  return (
    <ArticlePage title={post.title} toc={toc}>
      <RichTextContent html={post.html} headingIdPrefix="sec" />
    </ArticlePage>
  );
}`,
  },
  docs: {
    title: '文件',
    intro:
      '側邊放頁面清單，中間放內文，容器較寬時右側放目錄。把各分組的頁面傳給 `nav`，並以 `href` 表示目前的頁面後，麵包屑與上一頁、下一頁會依導覽的順序產生（可用 `previous`、`next` 替換，傳入 `null` 則不顯示）。容器較窄時，側邊的導覽會收合，從「所有頁面」按鈕以側邊面板開啟。傳入 `updated` 與 `editHref` 後，會在內文之後顯示最後更新日期與「編輯此頁」。',
    code: `import { DocsPage } from '@genelab/gassan';

const nav = [
  { title: '開始使用', items: [
    { label: '概要', href: '/docs' },
    { label: '安裝', href: '/docs/install' },
  ] },
  { title: '指南', items: [
    { label: '表單', href: '/docs/forms', items: [
      { label: '驗證', href: '/docs/forms/validation' },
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
  a11yCaption: '文章清單、文章與文件的規格',
  samples: {
    blog: {
      description: '元件的設計，以及邊做邊學到的事。',
      categories: { all: '全部', design: '設計', forms: '表單', a11y: '無障礙' },
      authors: { sato: '佐藤葵', mori: '森陽斗' },
      articles: {
        slots: { title: '預約時段，額滿了也留在原位', excerpt: '移除已額滿的時段，其他時段的位置就會移動。正要按下的時段，會在手指底下變成另一個時間。這裡說明決定以刪除線保留下來的理由。' },
        birthDate: { title: '把出生日期欄位分成 3 個的理由', excerpt: '出生日期不讓人用日曆選。與其往回翻到幾十年前的月份，直接輸入數字還比較快。' },
        close: { title: '細數模態視窗的關閉方式', excerpt: 'Esc、遮罩、關閉按鈕、返回按鈕。4 條途徑要保留哪幾條，取決於視窗的種類。' },
        toast: { title: '快顯通知在消失之前，來得及讀完嗎', excerpt: '依字數決定顯示的時間。不讓它在朗讀結束之前消失。' },
        lineBreak: { title: '以文節決定日文的換行', excerpt: '為了不在「ご注文ありがとうござ / います」這樣的地方換行，所做的事。' },
        contrast: { title: '更換強調色，也依然讀得清楚', excerpt: '只要傳入 1 個品牌色，文字與底色的對比就能維持。' },
        table: { title: '依容器的寬度收合表格的欄', excerpt: '不是依畫面的寬度，而是依表格所在位置的寬度改變形式。' },
      },
    },
    post: {
      lead: '移除已額滿的時段，其他時段的位置就會移動。正要按下的時段，會在手指底下變成另一個時間。',
      caption: '排成等寬欄的時段',
      bio: '設計工程師。負責表單與預約相關的設計。',
      tags: { booking: '預約', a11y: '無障礙', forms: '表單' },
      html: '<p>製作預約頁面時，首先要決定的是「沒有空位的時段要怎麼呈現」。直接移除的話畫面會很清爽，但也會失去一些東西。</p><h2>不移除時段</h2><p>移除已額滿的時段後，剩下的時段會往前遞補。每次重新確認空位，排列都會改變，所以有時<strong>正要按下的時段，會在手指底下變成另一個時間</strong>。</p><p>因此，決定讓時段依傳入的順序排列，已額滿的時段則以無法按下的狀態保留下來。</p><h3>以刪除線傳達</h3><p>無法按下的時段，除了把顏色調淡，還會在時間上加刪除線。這是為了不依賴顏色的辨識。</p><h3>朗讀時也一樣</h3><p>每個時段都是單選按鈕，所以已額滿的時段會被讀成「無法選擇」。空位的數量，以時段上方的一行文字傳達。</p><h2>更換日期後，取消已選的時間</h2><p>更換日期後，時段的排列會改變。如果保留前一天選的時間，有時會以沒有空位的時間直接送出。</p><ul><li>更換日期後，取消原本選取的時間</li><li>選取之後才額滿的時段，視為尚未選擇</li></ul><h2>沒有空位的日子</h2><p>即使是連一個空位都沒有的日子，也不移除時段。先寫明「這一天沒有可預約的時間」，再把所有時段以無法按下的狀態顯示出來。</p><h2>總結</h2><p>不移動時段的位置、不只靠顏色傳達、不讓選取的時間停留在舊的狀態。守住這 3 點，就能從容地選擇預約。</p>',
    },
    docs: {
      sections: { start: '開始使用', guides: '指南', reference: '參考資料' },
      pages: {
        overview: '概要',
        install: '安裝',
        firstScreen: '第一個畫面',
        theme: '主題',
        forms: '表單',
        validation: '驗證',
        submit: '送出的流程',
        i18n: '多語言',
        components: '元件清單',
        changelog: '更新紀錄',
      },
      description: '從安裝套件、載入樣式，到把第一個元件顯示在畫面上。',
      headings: { requirements: '必要條件', install: '安裝套件', styles: '載入樣式', templates: '使用範本時', check: '確認可以運作', next: '接下來閱讀' },
      body: {
        requirements: '需要 React 18.2 以上。沒有其他相依套件。',
        install: '以套件管理工具安裝。',
        styles: '在應用程式的入口，只載入一次樣式。',
        templates: '如果要使用頁面範本，也要載入範本的樣式。不使用的話就不需要。',
        check: '放一個按鈕，確認它顯示在畫面上。',
        checkNote: '如果按鈕帶著框線與留白顯示出來，就表示樣式已經載入。',
        next: '接下來在「第一個畫面」組合頁面的外框與表單。要更換顏色的話，請閱讀「主題」。',
      },
      placeholder: '這個頁面是範例，所以沒有內文。內文的範例在「安裝」頁面。',
    },
  },
} satisfies typeof ja;
