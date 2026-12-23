/**
 * 読むページ（U-54 目次・U-55 記事のカード・P-54 記事の一覧・P-55 記事・P-56 ドキュメント）と、
 * リッチテキストの見出しの id（I-43）。
 *
 * jsdom はレイアウトを持たない（見出しの位置・列・付いてくる目次は測れない）。ここでは、役割と名前・並びの順・
 * いまの節の決め方（見出しの位置は getBoundingClientRect を差し替えて与える）・フォーカスの移り先・
 * 案内から作るパンくずと前後のページを見る。形は CSS の文字列と、ヘッドレス Chrome で確かめる（VERIFICATION.md）。
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ArticleCard,
  ArticleGrid,
  ArticleListPage,
  ArticlePage,
  DocsPage,
  GassanProvider,
  RichTextContent,
  SiteProvider,
  TableOfContents,
  englishLabels,
  richTextOutline,
  type ArticleSummary,
  type DocsNavSection,
  type TocItem,
} from '../src';

const strip = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');
const templatesCss = strip(readFileSync(resolve(process.cwd(), 'src/templates.css'), 'utf8'));
const stylesCss = strip(readFileSync(resolve(process.cwd(), 'src/styles.css'), 'utf8'));

function Site({ children }: { children: ReactNode }): ReactNode {
  return (
    <SiteProvider name="Atlas" links={{ home: '/' }} timeZone="Asia/Tokyo">
      {children}
    </SiteProvider>
  );
}
const renderInSite = (node: ReactNode) => render(<Site>{node}</Site>);

const texts = (nodes: Iterable<Element>): string[] => [...nodes].map((node) => node.textContent ?? '');

const TOC: TocItem[] = [
  { id: 'install', title: 'インストール' },
  { id: 'npm', title: 'npm で入れる', level: 3 },
  { id: 'cdn', title: 'CDN で読み込む', level: 3 },
  { id: 'usage', title: '使い方' },
  { id: 'faq', title: 'よくある質問' },
];

/** 目次と、その行き先の見出しのあるページ。 */
function TocPage({ items = TOC }: { items?: readonly TocItem[] }): ReactNode {
  return (
    <>
      <TableOfContents items={items} />
      {TOC.map((item) => (
        <h2 key={item.id} id={item.id}>
          {item.title}
        </h2>
      ))}
    </>
  );
}

/** 見出しの上の端の位置（px）を与える。jsdom は位置を持たないので、読む関数を差し替える。 */
function placeHeadings(tops: Record<string, number>): void {
  for (const [id, top] of Object.entries(tops)) {
    const heading = document.getElementById(id);
    if (!heading) throw new Error(`見出しが無い: ${id}`);
    heading.getBoundingClientRect = () => ({ top, bottom: top + 30, left: 0, right: 300, width: 300, height: 30, x: 0, y: top, toJSON: () => ({}) });
  }
}

/** スクロールの合図を送り、次のコマの読み直しまで進める。 */
async function scrollPage(target: EventTarget = document): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new Event('scroll'));
    await new Promise((done) => requestAnimationFrame(() => done(null)));
  });
}

const currentLinks = (): string[] => texts(document.querySelectorAll('.g-toc-link[aria-current]'));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('目次 / U-54', () => {
  it('U-54 目次は名前のある nav で、見出しへのリンクを順に並べ、段 3 の見出しを前の項目の中の一覧に入れる', () => {
    render(<TocPage />);
    const nav = screen.getByRole('navigation', { name: 'このページの内容' });
    expect(within(nav).getByRole('heading', { level: 2, name: 'このページの内容' })).toBeInTheDocument();
    expect(within(nav).getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['インストール', '#install'],
      ['npm で入れる', '#npm'],
      ['CDN で読み込む', '#cdn'],
      ['使い方', '#usage'],
      ['よくある質問', '#faq'],
    ]);
    const [top, nested] = within(nav).getAllByRole('list');
    expect(top?.tagName).toBe('OL');
    // 上の段は 3 項目。段 3 の 2 つは「インストール」の項目の中
    expect([...(top?.children ?? [])].map((item) => item.querySelector('a')?.textContent)).toEqual(['インストール', '使い方', 'よくある質問']);
    expect(nested?.parentElement).toBe(top?.children[0]);
    expect(texts(nested?.querySelectorAll('a') ?? [])).toEqual(['npm で入れる', 'CDN で読み込む']);
  });

  it('U-54 目次の見出しの文と段は変えられ、英語では「On this page」になる', () => {
    const { unmount } = render(<TableOfContents items={TOC} label="目次" headingLevel={3} />);
    expect(within(screen.getByRole('navigation', { name: '目次' })).getByRole('heading', { level: 3, name: '目次' })).toBeInTheDocument();
    unmount();
    render(
      <GassanProvider labels={englishLabels}>
        <TableOfContents items={TOC} />
      </GassanProvider>,
    );
    expect(screen.getByRole('navigation', { name: 'On this page' })).toBeInTheDocument();
  });

  it('U-54 目次のリンクを押すと、見出しへフォーカスを移し、その節を aria-current="location" で示す', async () => {
    const user = userEvent.setup();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<TocPage />);
    placeHeadings({ install: 900, npm: 1200, cdn: 1500, usage: 1800, faq: 2100 });
    await scrollPage();
    expect(currentLinks()).toEqual([]);
    const link = screen.getByRole('link', { name: '使い方' });
    await user.click(link);
    const heading = screen.getByRole('heading', { name: '使い方' });
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
    // フォーカスを受け取れない見出しには、tabindex を付けてから移す
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveFocus();
    expect(link).toHaveAttribute('aria-current', 'location');
    expect(currentLinks()).toEqual(['使い方']);
    expect(window.location.hash).toBe('#usage');
  });

  it('U-54 目次は、上の線を越えた最後の見出しをいまの節として示し、スクロールで読み直す', async () => {
    render(<TocPage />);
    // 窓の高さは 768px。上の線は 200px（高さの 3 分の 1 と 200px の小さい方）
    placeHeadings({ install: 40, npm: 260, cdn: 700, usage: 1200, faq: 1700 });
    await scrollPage();
    expect(currentLinks()).toEqual(['インストール']);
    placeHeadings({ install: -500, npm: -280, cdn: 160, usage: 660, faq: 1160 });
    await scrollPage();
    expect(currentLinks()).toEqual(['CDN で読み込む']);
    // 最初の見出しより上（リード文を読んでいる間）は、どれも示さない
    placeHeadings({ install: 400, npm: 620, cdn: 1060, usage: 1560, faq: 2060 });
    await scrollPage();
    expect(currentLinks()).toEqual([]);
  });

  it('U-54 目次から移った直後のスクロールでは節を読み直さず、利用者が送り始めたら読み直す', async () => {
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = vi.fn();
    render(<TocPage />);
    // 末尾の短い節は、上の線まで上がれない（「使い方」と「よくある質問」が、どちらも線の下に残る）
    placeHeadings({ install: -900, npm: -600, cdn: -300, usage: 320, faq: 520 });
    await scrollPage();
    expect(currentLinks()).toEqual(['CDN で読み込む']);
    await user.click(screen.getByRole('link', { name: '使い方' }));
    expect(currentLinks()).toEqual(['使い方']);
    // 移動で起きたスクロールでは、位置から読み直さない
    await scrollPage();
    expect(currentLinks()).toEqual(['使い方']);
    // 利用者がホイールで送り始めたら、位置から読み直す
    fireEvent.wheel(document.body);
    await scrollPage();
    expect(currentLinks()).toEqual(['CDN で読み込む']);
  });

  it('U-54 末尾まで送ったら、最後の見出しをいまの節にする（窓のスクロールでも、器のスクロールでも）', async () => {
    const { container } = render(
      <div data-testid="scroller" style={{ overflowY: 'auto' }}>
        <TocPage />
      </div>,
    );
    placeHeadings({ install: -900, npm: -600, cdn: -300, usage: 320, faq: 520 });
    const scroller = within(container).getByTestId('scroller');
    Object.defineProperties(scroller, { scrollHeight: { value: 2000, configurable: true }, clientHeight: { value: 600, configurable: true }, scrollTop: { value: 1000, configurable: true, writable: true } });
    await scrollPage(scroller);
    expect(currentLinks()).toEqual(['CDN で読み込む']);
    scroller.scrollTop = 1400;
    await scrollPage(scroller);
    expect(currentLinks()).toEqual(['よくある質問']);
  });

  it('U-54 器の中で送る本文では、上の線を器の上の端から測る', async () => {
    const { container } = render(
      <div data-testid="scroller" style={{ overflowY: 'auto' }}>
        <TocPage />
      </div>,
    );
    const scroller = within(container).getByTestId('scroller');
    // 器は画面の上から 400px の所にあり、高さは 300px。線は 400 + 300 / 3 = 500px（窓から測ると 200px で、どの見出しも越えない）
    scroller.getBoundingClientRect = () => ({ top: 400, bottom: 700, left: 0, right: 600, width: 600, height: 300, x: 0, y: 400, toJSON: () => ({}) });
    Object.defineProperties(scroller, { scrollHeight: { value: 2000, configurable: true }, clientHeight: { value: 300, configurable: true }, scrollTop: { value: 100, configurable: true } });
    placeHeadings({ install: 300, npm: 480, cdn: 520, usage: 900, faq: 1200 });
    await scrollPage(scroller);
    expect(currentLinks()).toEqual(['npm で入れる']);
  });

  it('U-54 項目が無ければ何も描かない。行き先の見出しが無いリンクは、ブラウザのページ内リンクに任せる', async () => {
    const { container, rerender } = render(<TableOfContents items={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<TableOfContents items={[{ id: 'missing', title: '無い見出し' }]} />);
    const link = screen.getByRole('link', { name: '無い見出し' });
    const notPrevented = fireEvent.click(link);
    expect(notPrevented).toBe(true);
    expect(link).not.toHaveAttribute('aria-current');
  });
});

describe('記事のカード / U-55', () => {
  it('U-55 記事のカードは article で、名前は題。絵・カテゴリー・題のリンク・抜き出し・書いた人と公開日と読む時間の順に並べる', () => {
    renderInSite(
      <ArticleCard
        title="予約の枠を、空きのまま見せる"
        href="/blog/slots"
        image={{ src: '/cover.png', alt: '' }}
        category="設計"
        excerpt="埋まっている枠を消すと、ほかの枠の位置が動く。"
        author="佐藤 あおい"
        date="2026-12-01"
        readingMinutes={5}
      />,
    );
    const card = screen.getByRole('article', { name: '予約の枠を、空きのまま見せる' });
    const heading = within(card).getByRole('heading', { level: 3, name: '予約の枠を、空きのまま見せる' });
    expect(within(heading).getByRole('link')).toHaveAttribute('href', '/blog/slots');
    // カードの中で押せるのは、題のリンクだけ
    expect(within(card).getAllByRole('link')).toHaveLength(1);
    const order = ['.g-article-card-image', '.g-article-card-category', '.g-article-card-title', '.g-article-card-excerpt', '.g-article-card-meta'].map((selector) => card.querySelector(selector));
    expect(order.every((node) => node !== null)).toBe(true);
    for (let index = 1; index < order.length; index += 1) {
      expect((order[index - 1] as Element).compareDocumentPosition(order[index] as Element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(card.querySelector('.g-article-card-image')).toHaveAttribute('loading', 'lazy');
    expect(texts(within(card).getAllByRole('listitem'))).toEqual(['佐藤 あおい', '2026年12月1日', '5分で読めます']);
  });

  it('U-55 記事のカードの公開日は time 要素で、日付だけの文字列はそのままの日として、時刻のある値は timeZone で書く', () => {
    renderInSite(
      <>
        <ArticleCard title="日付だけ" href="/a" date="2026-12-01" />
        <ArticleCard title="時刻つき" href="/b" date="2026-12-01T16:30:00Z" />
      </>,
    );
    const dateOnly = within(screen.getByRole('article', { name: '日付だけ' })).getByText('2026年12月1日');
    expect(dateOnly.tagName).toBe('TIME');
    expect(dateOnly).toHaveAttribute('datetime', '2026-12-01');
    // UTC の 16:30 は、東京では翌日の 1:30
    const withTime = within(screen.getByRole('article', { name: '時刻つき' })).getByText('2026年12月2日');
    expect(withTime).toHaveAttribute('datetime', '2026-12-01T16:30:00.000Z');
    // 何も渡さなければ、書いた人・日付・読む時間の一覧そのものを出さない
    expect(within(screen.getByRole('article', { name: '日付だけ' })).getAllByRole('listitem')).toHaveLength(1);
  });

  it('U-55 記事のカードの並びは一覧で、カードを 1 つずつ項目にする。向き・見出しの段・絵の比率・リンクの描き方を渡せる', () => {
    renderInSite(
      <ArticleGrid aria-label="新しい記事">
        <ArticleCard title="一つ目" href="/1" orientation="horizontal" headingLevel={2} image={{ src: '/1.png', alt: '' }} ratio="4 / 3" />
        {null}
        <ArticleCard title="二つ目" href="/2" renderLink={(link) => <a {...link} data-router="yes" />} />
      </ArticleGrid>,
    );
    const list = screen.getByRole('list', { name: '新しい記事' });
    expect(list.children).toHaveLength(2);
    const first = within(list).getByRole('article', { name: '一つ目' });
    expect(first).toHaveAttribute('data-orientation', 'horizontal');
    expect(within(first).getByRole('heading', { level: 2 })).toBeInTheDocument();
    expect(first.querySelector<HTMLElement>('.g-article-card-media')?.style.getPropertyValue('--g-ratio')).toBe('4 / 3');
    const second = within(list).getByRole('article', { name: '二つ目' });
    expect(second).toHaveAttribute('data-orientation', 'vertical');
    expect(within(second).getByRole('link', { name: '二つ目' })).toHaveAttribute('data-router', 'yes');
    expect(second.querySelector('.g-article-card-media')).toBeNull();
  });

  it('U-54・U-55 目次と記事のカードの形（いまの節の地の色・広げた当たり・3 行で切る抜き出し・横向きの器）を CSS が持つ', () => {
    expect(stylesCss).toMatch(/\.g-toc-link\[aria-current\]\s*\{[^}]*background:[^;}]*var\(--g-accent\)[^}]*font-weight:\s*650/);
    expect(stylesCss).toMatch(/\.g-toc-list \.g-toc-list\s*\{[^}]*padding-inline-start:/);
    expect(stylesCss).toMatch(/\.g-article-card-link::after\s*\{[^}]*position:\s*absolute;\s*inset:\s*0/);
    expect(stylesCss).toMatch(/\.g-article-card:has\(\.g-article-card-link:focus-visible\)\s*\{[^}]*outline:\s*2px solid var\(--g-focus\)/);
    expect(stylesCss).toMatch(/\.g-article-card-excerpt\s*\{[^}]*-webkit-line-clamp:\s*3[^}]*overflow:\s*hidden/);
    expect(stylesCss).toMatch(/\.g-article-card\[data-orientation="horizontal"\]\s*\{\s*container-type:\s*inline-size/);
    expect(stylesCss).toMatch(/\.g-article-cards\s*\{[^}]*repeat\(auto-fill,\s*minmax\(min\(100%,\s*16rem\),\s*1fr\)\)/);
  });
});

const ARTICLE_HTML = '<p>はじめに。</p><h2>枠を<strong>消さない</strong></h2><p>本文。</p><h3>取り消し線</h3><p>本文。</p><blockquote><h2>引用の中の見出し</h2></blockquote><h2>まとめ &amp; 次回</h2>';

describe('リッチテキストの見出し / I-43', () => {
  it('I-43 richTextOutline は見出しを出てくる順に返し、RichTextContent の headingIdPrefix が同じ id を見出しに付ける', () => {
    const outline = richTextOutline(ARTICLE_HTML, { idPrefix: 'sec' });
    expect(outline).toEqual([
      { id: 'sec-1', title: '枠を消さない', level: 2 },
      { id: 'sec-2', title: '取り消し線', level: 3 },
      { id: 'sec-3', title: '引用の中の見出し', level: 2 },
      { id: 'sec-4', title: 'まとめ & 次回', level: 2 },
    ]);
    const { container, rerender } = render(<RichTextContent html={ARTICLE_HTML} headingIdPrefix="sec" />);
    const headings = [...container.querySelectorAll('h2, h3')];
    expect(headings.map((heading) => [heading.id, heading.textContent])).toEqual(outline.map((item) => [item.id, item.title]));
    // 目次から移ったときにフォーカスを受け取れる
    expect(headings.every((heading) => heading.getAttribute('tabindex') === '-1')).toBe(true);
    // 渡さなければ、見出しに id を付けない
    rerender(<RichTextContent html={ARTICLE_HTML} />);
    expect([...container.querySelectorAll('h2, h3')].some((heading) => heading.hasAttribute('id') || heading.hasAttribute('tabindex'))).toBe(false);
  });

  it('I-43 richTextOutline は tools に従う（見出しを使わせない本文は、目次に何も出さない）', () => {
    expect(richTextOutline(ARTICLE_HTML, { idPrefix: 'sec', tools: ['bold', 'heading'] }).map((item) => item.title)).toEqual(['枠を消さない', '引用の中の見出し', 'まとめ & 次回']);
    expect(richTextOutline(ARTICLE_HTML, { idPrefix: 'sec', tools: ['bold'] })).toEqual([]);
    expect(richTextOutline('', { idPrefix: 'sec' })).toEqual([]);
  });
});

const ARTICLES: ArticleSummary[] = [
  { id: 'a1', title: '日付の欄を 3 つに分ける理由', href: '/blog/birth-date', category: 'フォーム', excerpt: '生年月日は、カレンダーで選ばせない。', author: { name: '森 はると' }, date: '2026-11-20', readingMinutes: 4 },
  { id: 'a2', title: 'モーダルの閉じ方を数える', href: '/blog/close', category: '設計', date: '2026-11-05' },
  { id: 'a3', title: 'トーストは、消える前に読めるか', href: '/blog/toast' },
];
const FEATURED: ArticleSummary = { id: 'f1', title: '予約の枠を、空きのまま見せる', href: '/blog/slots', category: '設計', image: { src: '/slots.png', alt: '' }, author: { name: '佐藤 あおい' }, date: '2026-12-01', readingMinutes: 5 };
const CATEGORIES = [
  { label: 'すべて', href: '/blog' },
  { label: '設計', href: '/blog/category/design' },
  { label: 'フォーム', href: '/blog/category/forms' },
];

describe('記事の一覧 / P-54', () => {
  it('P-54 記事の一覧は、見出し・フィードへのリンク・カテゴリーの案内・先頭の 1 本・カードの並び・ページ送りを出す', () => {
    renderInSite(
      <ArticleListPage
        layout={false}
        description="部品の設計の覚え書き。"
        articles={ARTICLES}
        featured={FEATURED}
        categories={CATEGORIES}
        currentCategory="/blog"
        page={2}
        pageCount={5}
        getPageHref={(page) => `/blog?page=${String(page)}`}
        feedHref="/blog/feed.xml"
      />,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'ブログ' })).toBeInTheDocument();
    expect(screen.getByText('部品の設計の覚え書き。')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'RSS で購読する' })).toHaveAttribute('href', '/blog/feed.xml');
    const categories = screen.getByRole('navigation', { name: 'カテゴリー' });
    expect(texts(within(categories).getAllByRole('link'))).toEqual(['すべて', '設計', 'フォーム']);
    expect(within(categories).getByRole('link', { name: 'すべて' })).toHaveAttribute('aria-current', 'page');
    expect(within(categories).getByRole('link', { name: '設計' })).not.toHaveAttribute('aria-current');
    // 記事の見出しは h2（ページの見出しのすぐ下）。先頭の 1 本は横向き
    expect(texts(screen.getAllByRole('heading', { level: 2 }))).toEqual([FEATURED.title, ...ARTICLES.map((article) => article.title)]);
    expect(screen.getByRole('article', { name: FEATURED.title })).toHaveAttribute('data-orientation', 'horizontal');
    const first = screen.getByRole('article', { name: '日付の欄を 3 つに分ける理由' });
    expect(first.closest('ul')).toHaveClass('g-article-cards');
    expect(texts(within(first).getAllByRole('listitem'))).toEqual(['森 はると', '2026年11月20日', '4分で読めます']);
    const pagination = screen.getByRole('navigation', { name: 'ページ送り' });
    expect(within(pagination).getByRole('link', { name: '3ページ目' })).toHaveAttribute('href', '/blog?page=3');
    expect(within(pagination).getByRole('link', { name: '2ページ目' })).toHaveAttribute('aria-current', 'page');
  });

  it('P-54 記事が 1 本も無ければ空の状態を出し、ページが 1 つならページ送りを出さない。題は差し替えられる', () => {
    const { rerender } = renderInSite(<ArticleListPage layout={false} title="お知らせ" articles={[]} getPageHref={(page) => `/news?page=${String(page)}`} />);
    expect(screen.getByRole('heading', { level: 1, name: 'お知らせ' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'まだ記事がありません' })).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
    rerender(
      <Site>
        <ArticleListPage layout={false} articles={ARTICLES} />
      </Site>,
    );
    expect(screen.queryByRole('heading', { name: 'まだ記事がありません' })).toBeNull();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.queryByRole('navigation', { name: 'ページ送り' })).toBeNull();
  });
});

describe('記事 / P-55', () => {
  it('P-55 記事は article の中に、カテゴリー・題・リード・書いた人・公開日と更新日・読む時間・絵を並べる', () => {
    renderInSite(
      <ArticlePage
        layout={false}
        title="予約の枠を、空きのまま見せる"
        description="埋まっている枠を消すと、ほかの枠の位置が動く。"
        category={{ label: '設計', href: '/blog/category/design' }}
        author={{ name: '佐藤 あおい', href: '/authors/sato' }}
        published="2026-12-01"
        updated="2026-12-10"
        readingMinutes={5}
        cover={{ src: '/slots.png', alt: '時刻の枠の並び', caption: '同じ幅の列に並べた枠', ratio: '2 / 1' }}
      >
        <p>本文の段落。</p>
      </ArticlePage>,
    );
    const article = screen.getByRole('article');
    expect(within(article).getByRole('heading', { level: 1, name: '予約の枠を、空きのまま見せる' })).toBeInTheDocument();
    expect(within(article).getByRole('link', { name: '設計' })).toHaveAttribute('href', '/blog/category/design');
    expect(article.querySelector('.g-article-lead')).toHaveTextContent('埋まっている枠を消すと、ほかの枠の位置が動く。');
    expect(within(article).getByRole('link', { name: '佐藤 あおい' })).toHaveAttribute('href', '/authors/sato');
    const meta = article.querySelector('.g-article-meta') as HTMLElement;
    expect(texts(within(meta).getAllByRole('listitem'))).toEqual(['公開日 2026年12月1日', '更新日 2026年12月10日', '5分で読めます']);
    expect([...meta.querySelectorAll('time')].map((time) => time.getAttribute('datetime'))).toEqual(['2026-12-01', '2026-12-10']);
    const figure = within(article).getByRole('figure');
    expect(within(figure).getByRole('img', { name: '時刻の枠の並び' })).toHaveAttribute('src', '/slots.png');
    expect(figure.querySelector('figcaption')).toHaveTextContent('同じ幅の列に並べた枠');
    expect(figure.style.getPropertyValue('--g-ratio')).toBe('2 / 1');
    expect(within(article).getByText('本文の段落。').closest('.g-prose')).toHaveClass('g-article-body');
    // 渡していないものは出さない
    expect(article).not.toHaveAttribute('data-toc');
    expect(within(article).queryByRole('navigation')).toBeNull();
    expect(article.querySelector('.g-article-footer')).toBeNull();
    expect(document.querySelector('.g-article-after')).toBeNull();
  });

  it('P-55 記事の目次は見出しが 2 つ以上のときに出し、リッチテキストの本文の見出しへ移れる', async () => {
    const user = userEvent.setup();
    Element.prototype.scrollIntoView = vi.fn();
    const toc = richTextOutline(ARTICLE_HTML, { idPrefix: 'sec' });
    const { rerender } = renderInSite(
      <ArticlePage layout={false} title="題" toc={toc}>
        <RichTextContent html={ARTICLE_HTML} headingIdPrefix="sec" />
      </ArticlePage>,
    );
    const article = screen.getByRole('article');
    expect(article).toHaveAttribute('data-toc');
    const nav = within(article).getByRole('navigation', { name: 'このページの内容' });
    // 目次は、DOM では本文の前
    expect(nav.compareDocumentPosition(article.querySelector('.g-article-body') as Element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await user.click(within(nav).getByRole('link', { name: '取り消し線' }));
    expect(within(article).getByRole('heading', { level: 3, name: '取り消し線' })).toHaveFocus();
    rerender(
      <Site>
        <ArticlePage layout={false} title="題" toc={toc.slice(0, 1)}>
          <RichTextContent html={ARTICLE_HTML} headingIdPrefix="sec" />
        </ArticlePage>
      </Site>,
    );
    expect(screen.getByRole('article')).not.toHaveAttribute('data-toc');
    expect(screen.queryByRole('navigation', { name: 'このページの内容' })).toBeNull();
  });

  it('P-55 記事の終わりに、タグ・書いた人の紹介・前後の記事・関連する記事を出す', () => {
    renderInSite(
      <ArticlePage
        layout={false}
        title="題"
        author={{ name: '佐藤 あおい', bio: 'デザインエンジニア。フォームの設計を担当。' }}
        tags={[
          { label: '予約', href: '/blog/tag/booking' },
          { label: 'アクセシビリティ', href: '/blog/tag/a11y' },
        ]}
        previous={{ title: 'モーダルの閉じ方を数える', href: '/blog/close' }}
        next={{ title: '日付の欄を 3 つに分ける理由', href: '/blog/birth-date' }}
        related={ARTICLES.slice(0, 2)}
      >
        <p>本文。</p>
      </ArticlePage>,
    );
    const article = screen.getByRole('article', { name: '' });
    const tags = within(article).getByRole('list', { name: 'タグ' });
    expect(within(tags).getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['予約', '/blog/tag/booking'],
      ['アクセシビリティ', '/blog/tag/a11y'],
    ]);
    const about = within(article).getByRole('region', { name: 'この記事を書いた人' });
    expect(about).toHaveTextContent('佐藤 あおい');
    expect(about).toHaveTextContent('デザインエンジニア。フォームの設計を担当。');
    // href が無ければ、書いた人の名前はリンクにしない
    expect(within(article).queryByRole('link', { name: '佐藤 あおい' })).toBeNull();
    // 前後の記事と関連する記事は、article の外
    const pager = screen.getByRole('navigation', { name: '前後の記事' });
    expect(article.contains(pager)).toBe(false);
    expect(within(pager).getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href'), link.className])).toEqual([
      ['前の記事モーダルの閉じ方を数える', '/blog/close', 'g-pager-link g-pager-previous'],
      ['次の記事日付の欄を 3 つに分ける理由', '/blog/birth-date', 'g-pager-link g-pager-next'],
    ]);
    const related = screen.getByRole('region', { name: '関連する記事' });
    expect(texts(within(related).getAllByRole('heading', { level: 3 }))).toEqual(ARTICLES.slice(0, 2).map((item) => item.title));
    expect(within(related).getByRole('list', { name: '関連する記事' })).toHaveClass('g-article-cards');
  });
});

const NAV: DocsNavSection[] = [
  { title: 'はじめに', items: [{ label: '概要', href: '/docs' }, { label: 'インストール', href: '/docs/install' }] },
  {
    title: '部品',
    items: [
      { label: 'モーダル', href: '/docs/modal', items: [{ label: '閉じ方', href: '/docs/modal/close' }, { label: 'フォーカス', href: '/docs/modal/focus' }] },
      { label: 'トースト', href: '/docs/toast' },
    ],
  },
];

describe('ドキュメント / P-56', () => {
  it('P-56 ドキュメントは、案内のいまのページに aria-current を付け、案内の並びからパンくずと前後のページを作る', () => {
    renderInSite(
      <DocsPage layout={false} title="閉じ方" description="モーダルを閉じる 4 つの道。" nav={NAV} href="/docs/modal/close" toc={[{ id: 'esc', title: 'Esc' }, { id: 'scrim', title: 'スクリム' }]}>
        <h2 id="esc">Esc</h2>
        <h2 id="scrim">スクリム</h2>
      </DocsPage>,
    );
    const nav = screen.getByRole('navigation', { name: 'ドキュメントのページ' });
    expect(texts(within(nav).getAllByRole('link'))).toEqual(['概要', 'インストール', 'モーダル', '閉じ方', 'フォーカス', 'トースト']);
    expect(texts(nav.querySelectorAll('[aria-current="page"]'))).toEqual(['閉じ方']);
    // まとまりの名前は一覧の名前になり、下のページは親の項目の中の一覧に入る
    const parts = within(nav).getByRole('list', { name: '部品' });
    expect(parts.children).toHaveLength(2);
    expect(texts(parts.children[0]?.querySelectorAll(':scope ul a') ?? [])).toEqual(['閉じ方', 'フォーカス']);
    const main = screen.getByRole('article');
    expect(main).toHaveAttribute('data-toc');
    expect(within(main).getByRole('heading', { level: 1, name: '閉じ方' })).toBeInTheDocument();
    expect(main.querySelector('.g-docs-description')).toHaveTextContent('モーダルを閉じる 4 つの道。');
    const crumbs = within(main).getByRole('navigation', { name: 'パンくずリスト' });
    expect(texts(within(crumbs).getAllByRole('listitem'))).toEqual(['部品', 'モーダル', '閉じ方']);
    expect(within(crumbs).getByRole('link', { name: 'モーダル' })).toHaveAttribute('href', '/docs/modal');
    expect(crumbs.querySelector('[aria-current="page"]')).toHaveTextContent('閉じ方');
    expect(within(main).getByRole('navigation', { name: 'このページの内容' })).toBeInTheDocument();
    const pager = within(main).getByRole('navigation', { name: '前後のページ' });
    expect(within(pager).getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['前のページモーダル', '/docs/modal'],
      ['次のページフォーカス', '/docs/modal/focus'],
    ]);
  });

  it('P-56 最初と最後のページは片方だけを出し、前後のページは渡したものを優先して、null なら出さない', () => {
    const { rerender } = renderInSite(
      <DocsPage layout={false} title="概要" nav={NAV} href="/docs">
        <p>本文。</p>
      </DocsPage>,
    );
    const links = (): (string | null)[][] => screen.getAllByRole('link').filter((link) => link.classList.contains('g-pager-link')).map((link) => [link.classList.contains('g-pager-next') ? 'next' : 'previous', link.getAttribute('href')]);
    expect(links()).toEqual([['next', '/docs/install']]);
    // まとまりの名前とページだけの道筋でも、パンくずを出す
    expect(texts(within(screen.getByRole('navigation', { name: 'パンくずリスト' })).getAllByRole('listitem'))).toEqual(['はじめに', '概要']);
    rerender(
      <Site>
        <DocsPage layout={false} title="トースト" nav={NAV} href="/docs/toast" next={{ title: '更新履歴', href: '/changelog' }}>
          <p>本文。</p>
        </DocsPage>
      </Site>,
    );
    expect(links()).toEqual([
      ['previous', '/docs/modal/focus'],
      ['next', '/changelog'],
    ]);
    rerender(
      <Site>
        <DocsPage layout={false} title="インストール" nav={NAV} href="/docs/install" previous={null} next={null}>
          <p>本文。</p>
        </DocsPage>
      </Site>,
    );
    expect(links()).toEqual([]);
    expect(screen.queryByRole('navigation', { name: '前後のページ' })).toBeNull();
    // 案内に無いページでは、前後もパンくずも作らない
    rerender(
      <Site>
        <DocsPage layout={false} title="案内に無いページ" nav={[{ items: [{ label: '概要', href: '/docs' }] }]} href="/docs/hidden">
          <p>本文。</p>
        </DocsPage>
      </Site>,
    );
    expect(links()).toEqual([]);
    expect(screen.queryByRole('navigation', { name: 'パンくずリスト' })).toBeNull();
  });

  it('P-56 「ページの一覧」のボタンで案内の面が開き、中のリンクを押すと閉じる', async () => {
    const user = userEvent.setup();
    renderInSite(
      <DocsPage layout={false} title="閉じ方" nav={NAV} href="/docs/modal/close">
        <p>本文。</p>
      </DocsPage>,
    );
    const button = screen.getByRole('button', { name: 'ページの一覧' });
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.click(button);
    const dialog = screen.getByRole('dialog', { name: 'ページの一覧' });
    const nav = within(dialog).getByRole('navigation', { name: 'ドキュメントのページ' });
    expect(texts(nav.querySelectorAll('[aria-current="page"]'))).toEqual(['閉じ方']);
    const link = within(nav).getByRole('link', { name: 'トースト' });
    link.addEventListener('click', (event) => event.preventDefault());
    await user.click(link);
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('P-56 最終更新日は time 要素で、編集のリンクと一緒に、渡したときだけ出す', () => {
    const { rerender } = renderInSite(
      <DocsPage layout={false} title="概要" nav={NAV} href="/docs" updated="2026-12-20" editHref="https://example.com/edit/docs/index.md">
        <p>本文。</p>
      </DocsPage>,
    );
    const footer = document.querySelector('.g-docs-footer') as HTMLElement;
    expect(footer).toHaveTextContent('最終更新日 2026年12月20日');
    expect(footer.querySelector('time')).toHaveAttribute('datetime', '2026-12-20');
    expect(within(footer).getByRole('link', { name: 'このページを編集する' })).toHaveAttribute('href', 'https://example.com/edit/docs/index.md');
    rerender(
      <Site>
        <DocsPage layout={false} title="概要" nav={NAV} href="/docs">
          <p>本文。</p>
        </DocsPage>
      </Site>,
    );
    expect(document.querySelector('.g-docs-footer')).toBeNull();
  });
});

describe('読むページの形と言語 / P-54〜P-56', () => {
  it('P-54〜P-56 読むページの形（目次の列・横の案内・前後のページ・本文・印刷）を CSS が持つ', () => {
    // 記事: 目次は DOM では本文の前。広い器で、本文の横の列に置いて付いてこさせる
    expect(templatesCss).toMatch(/@container \(min-width: 960px\)\s*\{[^@]*\.g-article\[data-toc\] > \.g-article-toc\s*\{[^}]*grid-column:\s*2;\s*grid-row:\s*2;\s*position:\s*sticky/);
    expect(templatesCss).toMatch(/\.g-article\s*\{[^}]*max-inline-size:\s*46rem/);
    // ドキュメント: 自分が器。800px から横の案内、1040px から目次の列
    expect(templatesCss).toMatch(/\.g-docs\s*\{\s*container-type:\s*inline-size/);
    expect(templatesCss).toMatch(/\.g-docs-sidebar\s*\{\s*display:\s*none/);
    expect(templatesCss).toMatch(/@container \(min-width: 800px\)\s*\{[^@]*\.g-docs-bar\s*\{\s*display:\s*none[^@]*\.g-docs-sidebar\s*\{[^}]*position:\s*sticky/);
    expect(templatesCss).toMatch(/@container \(min-width: 1040px\)\s*\{[^@]*\.g-docs-main\[data-toc\] > \.g-docs-toc\s*\{[^}]*position:\s*sticky/);
    // いまのページは地の色と太さ
    expect(templatesCss).toMatch(/\.g-docs-nav-link\[aria-current="page"\]\s*\{[^}]*background:[^}]*font-weight:\s*650/);
    // 前後のページ: 次は終わりの側。狭い器では縦に積む
    expect(templatesCss).toMatch(/\.g-pager-next\s*\{\s*grid-column:\s*2;\s*text-align:\s*end/);
    expect(templatesCss).toMatch(/@container \(max-width: 480px\)\s*\{\s*\.g-pager\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    // 本文の要素の形は詳細度 0（本文に置いた部品を上書きしない）。見出しは、移ったときに上に余白を残す
    expect(templatesCss).toMatch(/:where\(\.g-prose\) :where\(h2\)\s*\{/);
    expect(templatesCss).toMatch(/\.g-prose :is\(h2, h3\)\s*\{\s*scroll-margin-block-start:/);
    // 印刷では、目次と案内を省く
    expect(templatesCss).toMatch(/@media print\s*\{[^@]*:is\(\.g-article-toc, \.g-article-after, \.g-docs-toc, \.g-docs-sidebar, \.g-docs-bar, \.g-pager\)\s*\{\s*display:\s*none/);
  });

  it('P-54〜P-56 英語では、読むページの文言と日付を英語で出す', () => {
    render(
      <GassanProvider labels={englishLabels}>
        <Site>
          <ArticleListPage layout={false} articles={[]} feedHref="/feed.xml" categories={CATEGORIES} />
          <ArticlePage layout={false} title="Title" published="2026-12-01" updated="2026-12-10" readingMinutes={5} author={{ name: 'Aoi Sato', bio: 'Design engineer.' }} tags={[{ label: 'Booking', href: '/t' }]} previous={{ title: 'Before', href: '/p' }} related={ARTICLES.slice(0, 1)}>
            <p>Body.</p>
          </ArticlePage>
          <DocsPage layout={false} title="Close" nav={NAV} href="/docs/modal/close" updated="2026-12-20" editHref="/edit">
            <p>Body.</p>
          </DocsPage>
        </Site>
      </GassanProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Blog' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Subscribe via RSS' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Categories' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'No articles yet' })).toBeInTheDocument();
    const meta = document.querySelector('.g-article-meta') as HTMLElement;
    expect(texts(within(meta).getAllByRole('listitem'))).toEqual(['Published December 1, 2026', 'Updated December 10, 2026', '5 min read']);
    expect(screen.getByRole('list', { name: 'Tags' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'About the author' })).toBeInTheDocument();
    expect(within(screen.getByRole('navigation', { name: 'Previous and next articles' })).getByRole('link')).toHaveTextContent('Previous articleBefore');
    expect(screen.getByRole('region', { name: 'Related articles' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Documentation pages' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All pages' })).toBeInTheDocument();
    expect(document.querySelector('.g-docs-footer')).toHaveTextContent('Last updated December 20, 2026');
    expect(screen.getByRole('link', { name: 'Edit this page' })).toBeInTheDocument();
    expect(texts(within(screen.getByRole('navigation', { name: 'Previous and next pages' })).getAllByRole('link'))).toEqual(['Previousモーダル', 'Nextフォーカス']);
  });

  it('読むページと部品は data-* を外側の要素へ渡す', () => {
    renderInSite(
      <>
        <TableOfContents items={TOC} data-probe="toc" />
        <ArticleCard title="題" href="/a" data-probe="card" />
        <ArticleGrid data-probe="grid">{null}</ArticleGrid>
        <RichTextContent html="<h2>見出し</h2>" headingIdPrefix="s" data-probe="rich" />
        <ArticleListPage layout={false} articles={[]} data-probe="list" />
        <ArticlePage layout={false} title="題" data-probe="article">
          <p>本文。</p>
        </ArticlePage>
        <DocsPage layout={false} title="題" nav={NAV} href="/docs" data-probe="docs">
          <p>本文。</p>
        </DocsPage>
      </>,
    );
    const probe = (name: string): Element | null => document.querySelector(`[data-probe="${name}"]`);
    expect(probe('toc')).toHaveClass('g-toc');
    expect(probe('card')).toHaveClass('g-article-card');
    expect(probe('grid')).toHaveClass('g-article-cards');
    expect(probe('rich')).toHaveClass('g-rich-text');
    expect(probe('list')?.firstElementChild).toHaveClass('g-articles');
    expect(probe('article')?.firstElementChild).toHaveClass('g-article');
    expect(probe('docs')?.firstElementChild).toHaveClass('g-docs');
  });
});
