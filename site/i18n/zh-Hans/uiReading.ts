import type ja from '../ja/uiReading';

export default {
  lead: 'TableOfContents、ArticleCard 和 ArticleGrid 是用于阅读页面的组件。适合文章和文档的目录、首页的“最新文章”、产品页面的“相关文章”这类把人引向文字内容的地方。整页做好的版本，在模板的“文章与文档”中。',
  toc: {
    title: '目录',
    intro:
      '`TableOfContents` 是把指向页面内各个标题的链接排列起来的导航。标题的 id 和文字，按在正文中出现的顺序通过 `items` 传入。`level: 3` 的项目，会归到前一个项目的下面。当前正在阅读的章节，用底色和字重来标示。放在哪里（跟随在旁边，还是放在正文上方），由使用方的容器决定。',
    exampleTitle: '正文与目录',
    exampleDescription: '滚动右侧（较窄时在下方）的正文，目录中的当前章节会随之移动。按下目录中的链接，会跳到对应的标题。',
  },
  card: {
    title: '文章卡片与网格',
    intro:
      '`ArticleCard` 把图片、分类、标题、摘要、作者、发布日期和阅读时间归拢在一张卡片里。放进 `ArticleGrid` 后，会按容器的宽度能容纳的列数排列。`orientation="horizontal"` 的卡片，在自身宽度足够时会把图片放在旁边。',
    exampleTitle: '文章卡片的网格',
    exampleDescription: '第 1 篇是横向的。下面的 3 篇，按容器的宽度能容纳的列数排列。按下卡片的任意位置，都会跳转到文章。',
  },
  behavior: {
    title: '设计思路',
    body: [
      '目录是带名称的导航（`nav`）。名称取自目录的标题（默认是“本页内容”）。',
      '当前正在阅读的章节，由越过上方那条线（屏幕上方三分之一处，最多 200px）的最后一个标题决定。滚动到末尾时，取最后一个标题。因为较短的章节有时升不到那条线。',
      '正文不是随页面滚动，而是在容器内滚动时（应用外框中的正文等），这条线从容器的上边缘算起。',
      '按下目录中的链接后，会滚动到标题，并把焦点也移到标题上。用键盘或读屏时，可以从那里接着往下读。被按下的章节，在用户自己开始滚动之前，会一直标示为当前章节。',
      '当前章节的链接会带上 `aria-current="location"`。不只靠颜色，也用字重来标示。',
      '文章卡片的链接只放在标题上。可点击区域铺满了整张卡片，所以按下图片或摘要也能跳转。每张卡片只有 1 个 Tab 键的停留点。',
      '发布日期用 `time` 元素书写。像 `\'2026-12-01\'` 这样只有日期的字符串，为了不因时区而偏到前一天或后一天，会原样当作那一天来书写。',
      '摘要截取到 3 行。图片按比例（`ratio`，默认 16:9）预先留出位置，所以加载时排列不会跳动。',
      '用路由的链接（Next.js 的 `Link` 等）跳转页面时，通过 `ArticleCard` 的 `renderLink` 传入渲染方式。',
    ],
  },
  codeCaption: '用法',
  code: `import { ArticleCard, ArticleGrid, TableOfContents } from '@genelab/gassan';

<TableOfContents
  items={[
    { id: 'install', title: '安装' },
    { id: 'package', title: '用软件包安装', level: 3 },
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
  a11yCaption: '目录与文章卡片的行为',
} satisfies typeof ja;
