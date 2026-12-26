import type ja from '../ja/uiReading';

export default {
  lead: 'TableOfContents、ArticleCard 與 ArticleGrid 是用在閱讀頁面的元件。適合用在文章或文件的目錄、首頁的「最新文章」、產品頁面的「相關文章」這類引導到文章的地方。整頁做好的版本，放在範本的「文章與文件」中。',
  toc: {
    title: '目錄',
    intro:
      '`TableOfContents` 是把通往頁面內各標題的連結排在一起的導覽。把標題的 id 與文字，依內文中出現的順序以 `items` 傳入。`level: 3` 的項目會放在前一個項目底下。目前閱讀的章節，以底色與粗細表示。放置的位置（跟在側邊，或放在內文上方）由使用端的容器決定。',
    exampleTitle: '內文與目錄',
    exampleDescription: '捲動右側（較窄時在下方）的內文，目錄中目前的章節就會跟著移動。按下目錄的連結，會移到那個標題。',
  },
  card: {
    title: '文章卡片與排列',
    intro:
      '`ArticleCard` 把圖片、分類、標題、摘要、作者、發布日期與閱讀時間整合在一張卡片中。放進 `ArticleGrid` 後，會依容器的寬度排成容納得下的欄數。`orientation="horizontal"` 的卡片，自身的寬度夠寬時會把圖片放在一旁。',
    exampleTitle: '文章卡片的排列',
    exampleDescription: '第 1 篇是橫向。下方的 3 篇，會依容器的寬度排成容納得下的欄數。按下卡片的任何位置，都會前往文章。',
  },
  behavior: {
    title: '設計上的考量',
    body: [
      '目錄是帶名稱的導覽（`nav`）。名稱取自目錄的標題（預設為「本頁內容」）。',
      '目前閱讀的章節，由最後一個越過上方基準線（距畫面頂端 3 分之 1 處，最多 200px）的標題決定。捲到最底時，則以最後一個標題為準。因為較短的章節有時無法上升到基準線。',
      '內文不是隨頁面，而是在容器中捲動時（例如應用程式外框中的內文），基準線從容器的上緣量起。',
      '按下目錄的連結後，會捲動到標題，並把焦點也移到標題。使用鍵盤或朗讀時，可以從那裡接著讀下去。按下的章節，在使用者自己開始捲動之前，會一直標示為目前的章節。',
      '目前章節的連結會加上 `aria-current="location"`。不只靠顏色，也以粗細表示。',
      '文章卡片的連結只放在標題上。可點按的範圍擴大到整張卡片，所以按圖片或摘要也能前往。Tab 的停留點，每張卡片只有一個。',
      '發布日期以 `time` 元素寫出。像 `\'2026-12-01\'` 這樣只有日期的字串，為了不因時區而偏移到前後一天，會直接當作那一天寫出。',
      '摘要在 3 行處截斷。圖片會先依比例（`ratio`，預設為 16:9）預留位置，所以載入時排列不會跳動。',
      '要用路由的連結（Next.js 的 `Link` 等）切換頁面時，以 `ArticleCard` 的 `renderLink` 傳入繪製方式。',
    ],
  },
  codeCaption: '用法',
  code: `import { ArticleCard, ArticleGrid, TableOfContents } from '@genelab/gassan';

<TableOfContents
  items={[
    { id: 'install', title: '安裝' },
    { id: 'package', title: '以套件安裝', level: 3 },
    { id: 'usage', title: '用法' },
  ]}
/>

<ArticleGrid aria-label="最新文章">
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
  a11yCaption: '目錄與文章卡片的行為',
} satisfies typeof ja;
