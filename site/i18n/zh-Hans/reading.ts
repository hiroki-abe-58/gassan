import type ja from '../ja/reading';

export default {
  lead: '文章列表、文章、文档。为博客、公告、产品说明书这类让人阅读文字的页面，准备了这三个页面。文章的数据、正文、分页都留给应用自己处理，页面只负责排列方式、正文易读的宽度，以及目录和前后的导航。页眉和页脚由网站外框（SiteLayout）绘制。',
  list: {
    title: '文章列表',
    variants: { first: '第一页', empty: '没有文章时' },
    intro:
      '在标题下方，排列分类导航和文章卡片。卡片的标题是 `h2`，标题链接的可点击区域铺满了整张卡片。通过 `featured` 传入的那一篇，在容器较宽时会把图片放在旁边，放大显示（只在第一页传入）。分页由应用自己（服务器）进行，传入 `getPageHref` 后，分页会以链接输出（列表的页码保存在地址中）。分类连同“全部”在内都由应用传入，当前查看的分类用 `currentCategory` 标示。',
    code: `import { ArticleListPage } from '@genelab/gassan';

export function Blog({ articles, featured, page, pageCount }) {
  return (
    <ArticleListPage
      description="组件的设计，以及在制作过程中弄明白的事。"
      articles={articles}
      featured={page === 1 ? featured : undefined}
      categories={[
        { label: '全部', href: '/blog' },
        { label: '设计', href: '/blog/category/design' },
        { label: '表单', href: '/blog/category/forms' },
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
    variants: { long: '带目录的文章', short: '短文章' },
    intro:
      '在标题、导语、作者、发布日期和更新日期、阅读时间、图片之后，以易读的行长（46rem）放置正文。正文通过 `children` 传入，其中的标题从 `h2` 开始。把正文的标题传给 `toc` 后，会显示目录（`TableOfContents`），在容器较宽时会跟随在正文旁边。当前正在阅读的章节，在目录中会带上 `aria-current="location"`。正文之后，放置标签、作者介绍（传入 `author.bio` 时）、上一篇与下一篇文章、相关文章。',
    code: `import { ArticlePage } from '@genelab/gassan';

export function Post({ post }) {
  return (
    <ArticlePage
      title={post.title}
      description={post.lead}
      category={{ label: '设计', href: '/blog/category/design' }}
      author={{ name: '佐藤葵', href: '/authors/sato', bio: '设计工程师。' }}
      published="2026-12-01"
      updated="2026-12-10"
      readingMinutes={5}
      cover={{ src: post.cover, alt: '', caption: '排成等宽列的时段' }}
      toc={post.headings}
      tags={[{ label: '预约', href: '/blog/tag/booking' }]}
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
    title: '从正文生成目录',
    intro:
      '如果正文是用 `RichTextEditor` 写的 HTML（或来自 CMS 的 HTML），`richTextOutline` 会按出现的顺序返回标题（`h2`、`h3`）。把同一个 `idPrefix` 传给 `RichTextContent` 的 `headingIdPrefix`，标题就会带上相同的 id，可以从目录跳转过去。id 用出现顺序的编号生成，所以即使有 2 个文字相同的标题也不会重复。如果是自己写的正文（MDX 等），就给标题加上 id，并在 `toc` 中列出 `{ id, title, level }`。',
    code: `import { ArticlePage, RichTextContent, richTextOutline } from '@genelab/gassan';

export function Post({ post }) {
  // [{ id: 'sec-1', title: '不移除时段', level: 2 }, …]
  const toc = richTextOutline(post.html, { idPrefix: 'sec' });

  return (
    <ArticlePage title={post.title} toc={toc}>
      <RichTextContent html={post.html} headingIdPrefix="sec" />
    </ArticlePage>
  );
}`,
  },
  docs: {
    title: '文档',
    intro:
      '侧边放页面列表，中间放正文，容器较宽时在右侧放目录。通过 `nav` 传入按分组划分的页面，并用 `href` 标示当前页面，面包屑和上一页、下一页就会根据导航的顺序生成（可以用 `previous`、`next` 替换，传 `null` 则不显示）。容器较窄时，侧边的导航会收起，从“全部页面”按钮以侧边面板打开。传入 `updated` 和 `editHref` 后，会在正文之后显示最后更新日期和“编辑此页”。',
    code: `import { DocsPage } from '@genelab/gassan';

const nav = [
  { title: '开始使用', items: [
    { label: '概览', href: '/docs' },
    { label: '安装', href: '/docs/install' },
  ] },
  { title: '指南', items: [
    { label: '表单', href: '/docs/forms', items: [
      { label: '校验', href: '/docs/forms/validation' },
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
  a11yCaption: '文章列表、文章和文档的规范',
  samples: {
    blog: {
      description: '组件的设计，以及在制作过程中弄明白的事。',
      categories: { all: '全部', design: '设计', forms: '表单', a11y: '无障碍' },
      authors: { sato: '佐藤葵', mori: '森阳斗' },
      articles: {
        slots: { title: '已约满的预约时段，保留而不移除', excerpt: '把已约满的时段移除，其他时段的位置就会变动。正要按下的时段，会在手指下变成另一个时间。这里写一写决定用删除线把它保留下来的理由。' },
        birthDate: { title: '把出生日期的输入框分成 3 个的理由', excerpt: '出生日期不让人用日历来选。比起翻回几十年前的月份，直接输入数字更快。' },
        close: { title: '数一数模态框的关闭方式', excerpt: 'Esc、遮罩层、关闭按钮、返回按钮。这 4 条途径保留哪几条，由窗口的种类决定。' },
        toast: { title: '轻提示在消失之前，来得及读完吗', excerpt: '根据字数决定显示多长时间。确保不会在读屏读完之前消失。' },
        lineBreak: { title: '日语的换行，按文节来决定', excerpt: '为了不在「ご注文ありがとうござ / います」这样的位置断开，我们做了哪些事。' },
        contrast: { title: '换了强调色，也依然读得清', excerpt: '只要传入 1 个品牌色，文字与底色的对比就能保持。' },
        table: { title: '按容器的宽度折叠表格的列', excerpt: '不是按屏幕的宽度，而是按放置表格的位置的宽度来改变形态。' },
      },
    },
    post: {
      lead: '把已约满的时段移除，其他时段的位置就会变动。正要按下的时段，会在手指下变成另一个时间。',
      caption: '排成等宽列的时段',
      bio: '设计工程师。负责表单和预约相关的设计。',
      tags: { booking: '预约', a11y: '无障碍', forms: '表单' },
      html: '<p>制作预约页面时，最先要决定的是“没有空位的时段该怎么展示”。把它们移除，画面确实清爽，但也会失去一些东西。</p><h2>不移除时段</h2><p>把约满的时段移除后，剩下的时段会向前补位。每次重新确认空位，排列都会变化，所以有时<strong>正要按下的时段，会在手指下变成另一个时间</strong>。</p><p>因此，我们决定让时段按传入的顺序排列，已约满的时段以不能按下的状态保留。</p><h3>用删除线来传达</h3><p>不能按下的时段，不只是把颜色调淡，还要在时间上画删除线。这是为了不依赖对颜色的分辨。</p><h3>读屏时也一样</h3><p>时段都是单选按钮，所以已约满的时段会被读作“不可选”。空位的数量，用时段上方的一行文字来传达。</p><h2>换了日期，就取消时间</h2><p>更换日期后，时段的排列会变化。如果保留前一天选中的时间，有时会带着没有空位的时间直接提交。</p><ul><li>更换日期后，取消之前选中的时间</li><li>选中之后被约满的时段，视为未选择</li></ul><h2>没有空位的日子</h2><p>即使是 1 个空位都没有的日子，也不移除时段。写明“这一天没有空位”，再把所有时段以不能按下的状态展示出来。</p><h2>总结</h2><p>不移动时段的位置，不只靠颜色传达，不让选中的时间停留在过时的状态。守住这 3 点，预约就能从容地选择。</p>',
    },
    docs: {
      sections: { start: '开始使用', guides: '指南', reference: '参考' },
      pages: {
        overview: '概览',
        install: '安装',
        firstScreen: '第一个界面',
        theme: '主题',
        forms: '表单',
        validation: '校验',
        submit: '提交的流程',
        i18n: '多语言',
        components: '组件列表',
        changelog: '更新日志',
      },
      description: '从安装软件包、加载样式，到把第一个组件显示在界面上。',
      headings: { requirements: '所需条件', install: '安装软件包', styles: '加载样式', templates: '使用模板时', check: '确认可以运行', next: '接下来读什么' },
      body: {
        requirements: '需要 React 18.2 及以上。没有其他依赖。',
        install: '用包管理器安装。',
        styles: '在应用的入口处，只加载一次样式。',
        templates: '如果要使用页面模板，还要加载模板的样式。不用的话就不需要。',
        check: '放 1 个按钮，确认它显示在界面上。',
        checkNote: '如果按钮带着边框和留白显示出来，就说明样式已经加载。',
        next: '接下来在“第一个界面”中，组装页面的外框和表单。想改颜色的话，请阅读“主题”。',
      },
      placeholder: '此页面是示例，所以没有正文。正文的示例在“安装”页面中。',
    },
  },
} satisfies typeof ja;
