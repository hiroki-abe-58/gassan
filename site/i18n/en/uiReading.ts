import type ja from '../ja/uiReading';

export default {
  lead: 'TableOfContents, ArticleCard and ArticleGrid are components for pages that are read. Use them where you point people to text, such as the table of contents of an article or a documentation page, “New articles” on a home page, and “Related articles” on a product page. Ready-made pages are under “Articles and documentation” in the templates.',
  toc: {
    title: 'Table of contents',
    intro:
      '`TableOfContents` is navigation that lists links to the headings in a page. Pass the id and text of each heading as `items`, in the order they appear in the body. An item with `level: 3` goes under the item before it. The section being read is shown by a background color and by weight. Where it is placed (following at the side, or above the body) is decided by your container.',
    exampleTitle: 'A body and its table of contents',
    exampleDescription: 'Scroll the body on the right (below, when narrow), and the current section in the table of contents moves. Press a link in the table of contents, and it goes to that heading.',
  },
  card: {
    title: 'Article cards and grid',
    intro:
      '`ArticleCard` brings an image, a category, a title, an excerpt, the author, the published date and the reading time together in one card. Put the cards in an `ArticleGrid`, and they line up in as many columns as fit the width of the container. A card with `orientation="horizontal"` puts the image at the side when its own width is wide enough.',
    exampleTitle: 'A grid of article cards',
    exampleDescription: 'The first one is horizontal. The 3 below line up in as many columns as fit the width of the container. Press anywhere on a card, and it goes to the article.',
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'The table of contents is named navigation (`nav`). Its name comes from the heading of the table of contents (“On this page” by default).',
      'The section being read is the last heading that has passed a line near the top (one third of the way down the screen, up to 200px). When the page is scrolled to the end, it is the last heading, because a short section may not be able to rise as far as the line.',
      'When the body scrolls inside a container, not the page (the body inside an app shell, for example), the line is measured from the top edge of the container.',
      'Pressing a link in the table of contents scrolls to the heading and moves focus to the heading too. With a keyboard or a screen reader, you can read on from there. The pressed section stays marked as the current section until the user starts scrolling themselves.',
      'The link of the current section gets `aria-current="location"`. It is shown by weight as well, not by color alone.',
      'The link of an article card is on the title only. Its hit area is stretched over the whole card, so pressing the image or the excerpt follows the link too. There is one Tab stop per card.',
      "The published date is written as a `time` element. A date-only string such as `'2026-12-01'` is written as that very day, so that the time zone does not shift it to the day before or after.",
      'The excerpt is cut at 3 lines. The ratio (`ratio`, 16:9 by default) reserves the space for the image first, so the grid does not shift as images load.',
      'To navigate with a router’s link (such as `Link` in Next.js), pass how to render it through `renderLink` of `ArticleCard`.',
    ],
  },
  codeCaption: 'Usage',
  code: `import { ArticleCard, ArticleGrid, TableOfContents } from '@genelab/gassan';

<TableOfContents
  items={[
    { id: 'install', title: 'Installation' },
    { id: 'package', title: 'Install the package', level: 3 },
    { id: 'usage', title: 'Usage' },
  ]}
/>

<ArticleGrid aria-label="New articles">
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
  a11yCaption: 'How the table of contents and article cards behave',
} satisfies typeof ja;
