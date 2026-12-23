import type { ReactNode } from 'react';

import {
  ArticleListPage,
  ArticlePage,
  DocsPage,
  RichTextContent,
  richTextOutline,
  type ArticleSummary,
  type DocsNavItem,
  type DocsNavSection,
} from '@genelab/gassan';

import { useT } from '../i18n';
import { useRoute } from '../router';
import { preview } from './shared';

const CATEGORIES = ['design', 'forms', 'a11y'] as const;
type Category = (typeof CATEGORIES)[number];

/** 見本の記事（新しい順）。絵は site/public/media/photo-<n>.jpg を回して使う。 */
const POSTS = [
  { key: 'slots', category: 'design', author: 'sato', date: '2026-12-01', minutes: 5, photo: 1 },
  { key: 'birthDate', category: 'forms', author: 'mori', date: '2026-11-20', minutes: 4, photo: 2 },
  { key: 'close', category: 'design', author: 'sato', date: '2026-11-05', minutes: 7, photo: 3 },
  { key: 'toast', category: 'a11y', author: 'mori', date: '2026-10-28', minutes: 3, photo: 4 },
  { key: 'lineBreak', category: 'design', author: 'sato', date: '2026-10-14', minutes: 6, photo: 2 },
  { key: 'contrast', category: 'a11y', author: 'mori', date: '2026-09-30', minutes: 4, photo: 3 },
  { key: 'table', category: 'forms', author: 'sato', date: '2026-09-12', minutes: 5, photo: 4 },
] as const;

/** 本文の見出しの id の頭。目次（richTextOutline）と本文（RichTextContent）で揃える。 */
const HEADING_PREFIX = 'sec';

/** 見本の記事。category を渡すと、そのカテゴリーだけ。 */
function useArticles(category?: Category): ArticleSummary[] {
  const s = useT().reading.samples.blog;
  return POSTS.filter((post) => !category || post.category === category).map((post) => ({
    id: post.key,
    title: s.articles[post.key].title,
    href: preview(post.key === 'slots' ? 'article' : 'article-short'),
    image: { src: `media/photo-${String(post.photo)}.jpg`, alt: '' },
    category: s.categories[post.category],
    excerpt: s.articles[post.key].excerpt,
    author: { name: s.authors[post.author] },
    date: post.date,
    readingMinutes: post.minutes,
  }));
}

/** 記事の一覧。カテゴリーは #/preview/blog/<category> で切り替わる。 */
function Blog({ empty }: { empty: boolean }): ReactNode {
  const s = useT().reading.samples.blog;
  const slug = useRoute().segments[2];
  const category = CATEGORIES.find((name) => name === slug);
  const [featured, ...articles] = useArticles(category);
  const home = preview('blog');

  if (empty) return <ArticleListPage description={s.description} articles={[]} />;
  return (
    <ArticleListPage
      description={s.description}
      articles={articles}
      featured={featured}
      categories={[{ label: s.categories.all, href: home }, ...CATEGORIES.map((name) => ({ label: s.categories[name], href: `${home}/${name}` }))]}
      currentCategory={category ? `${home}/${category}` : home}
      page={1}
      pageCount={category ? 1 : 3}
      getPageHref={() => home}
      feedHref={home}
    />
  );
}

/** 記事。長い方は、リッチテキストの本文から目次を作る。 */
function Article({ short }: { short: boolean }): ReactNode {
  const { blog, post } = useT().reading.samples;
  const articles = useArticles();
  const home = preview('blog');
  const pager = (key: (typeof POSTS)[number]['key']): { title: string; href: string } => ({ title: blog.articles[key].title, href: preview('article-short') });

  if (short) {
    return (
      <ArticlePage
        title={blog.articles.birthDate.title}
        category={{ label: blog.categories.forms, href: `${home}/forms` }}
        author={{ name: blog.authors.mori }}
        published="2026-11-20"
        readingMinutes={4}
        previous={pager('close')}
        next={{ title: blog.articles.slots.title, href: preview('article') }}
      >
        <p>{blog.articles.birthDate.excerpt}</p>
      </ArticlePage>
    );
  }
  return (
    <ArticlePage
      title={blog.articles.slots.title}
      description={post.lead}
      category={{ label: blog.categories.design, href: `${home}/design` }}
      author={{ name: blog.authors.sato, href: home, bio: post.bio }}
      published="2026-12-01"
      updated="2026-12-10"
      readingMinutes={5}
      cover={{ src: 'media/photo-1.jpg', alt: '', caption: post.caption }}
      toc={richTextOutline(post.html, { idPrefix: HEADING_PREFIX })}
      tags={[
        { label: post.tags.booking, href: home },
        { label: post.tags.a11y, href: `${home}/a11y` },
        { label: post.tags.forms, href: `${home}/forms` },
      ]}
      previous={pager('birthDate')}
      related={articles.slice(1, 4)}
    >
      <RichTextContent html={post.html} headingIdPrefix={HEADING_PREFIX} />
    </ArticlePage>
  );
}

type DocKey = keyof ReturnType<typeof useT>['reading']['samples']['docs']['pages'];

interface DocEntry {
  key: DocKey;
  children?: readonly DocKey[];
}

/** 見本のドキュメントの、まとまりとページ。 */
const DOCS: readonly { section: 'start' | 'guides' | 'reference'; pages: readonly DocEntry[] }[] = [
  { section: 'start', pages: [{ key: 'overview' }, { key: 'install' }, { key: 'firstScreen' }] },
  { section: 'guides', pages: [{ key: 'theme' }, { key: 'forms', children: ['validation', 'submit'] }, { key: 'i18n' }] },
  { section: 'reference', pages: [{ key: 'components' }, { key: 'changelog' }] },
];
const DOC_KEYS: readonly DocKey[] = DOCS.flatMap((group) => group.pages.flatMap((page) => [page.key, ...(page.children ?? [])]));

const CODE_INSTALL = 'npm install @genelab/gassan';
const CODE_STYLES = "import '@genelab/gassan/styles.css';";
const CODE_TEMPLATES = "import '@genelab/gassan/templates.css';";
const CODE_CHECK = `import { Button } from '@genelab/gassan';

export function App() {
  return <Button>OK</Button>;
}`;

/** ドキュメント。ページは #/preview/docs/<page> で切り替わる（本文があるのは「インストール」だけ）。 */
function Docs(): ReactNode {
  const s = useT().reading.samples.docs;
  const slug = useRoute().segments[2];
  const current = DOC_KEYS.find((key) => key === slug) ?? 'install';
  const href = (key: DocKey): string => `${preview('docs')}/${key}`;
  const item = (key: DocKey, children?: readonly DocKey[]): DocsNavItem => ({ label: s.pages[key], href: href(key), items: children?.map((child) => item(child)) });
  const nav: DocsNavSection[] = DOCS.map((group) => ({ title: s.sections[group.section], items: group.pages.map((page) => item(page.key, page.children)) }));

  if (current !== 'install') {
    return (
      <DocsPage title={s.pages[current]} nav={nav} href={href(current)}>
        <p>{s.placeholder}</p>
      </DocsPage>
    );
  }
  return (
    <DocsPage
      title={s.pages.install}
      description={s.description}
      nav={nav}
      href={href('install')}
      toc={[
        { id: 'requirements', title: s.headings.requirements },
        { id: 'install', title: s.headings.install },
        { id: 'styles', title: s.headings.styles, level: 3 },
        { id: 'templates', title: s.headings.templates, level: 3 },
        { id: 'check', title: s.headings.check },
        { id: 'next', title: s.headings.next },
      ]}
      updated="2026-12-10"
      editHref={preview('docs')}
    >
      <h2 id="requirements">{s.headings.requirements}</h2>
      <p>{s.body.requirements}</p>
      <h2 id="install">{s.headings.install}</h2>
      <p>{s.body.install}</p>
      <pre>
        <code>{CODE_INSTALL}</code>
      </pre>
      <h3 id="styles">{s.headings.styles}</h3>
      <p>{s.body.styles}</p>
      <pre>
        <code>{CODE_STYLES}</code>
      </pre>
      <h3 id="templates">{s.headings.templates}</h3>
      <p>{s.body.templates}</p>
      <pre>
        <code>{CODE_TEMPLATES}</code>
      </pre>
      <h2 id="check">{s.headings.check}</h2>
      <p>{s.body.check}</p>
      <pre>
        <code>{CODE_CHECK}</code>
      </pre>
      <p>{s.body.checkNote}</p>
      <h2 id="next">{s.headings.next}</h2>
      <p>{s.body.next}</p>
    </DocsPage>
  );
}

export function ReadingPreview({ name }: { name: 'blog' | 'blog-empty' | 'article' | 'article-short' | 'docs' }): ReactNode {
  switch (name) {
    case 'blog':
    case 'blog-empty':
      return <Blog empty={name === 'blog-empty'} />;
    case 'article':
    case 'article-short':
      return <Article short={name === 'article-short'} />;
    case 'docs':
      return <Docs />;
  }
}
