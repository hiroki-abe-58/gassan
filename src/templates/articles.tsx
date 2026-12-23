import { useId, type CSSProperties, type ReactNode } from 'react';

import { ArticleCard, ArticleGrid } from '../article';
import { Avatar, EmptyState } from '../display';
import { domPassthrough } from '../internal/passthrough';
import { useLabels } from '../labels';
import { Pagination } from '../navigation';
import { usePhrase } from '../phrase';
import { TableOfContents, type TocItem } from '../table-of-contents';
import { formatDate } from './form';
import { articleLabels, articleListLabels } from './labels';
import { Pager, type PagerLink } from './reading-parts';
import { WithSiteLayout, type PublicPage } from './site-layout';
import { SiteLink, useTemplateLabels, useTimeZone } from './site';

export interface ArticleAuthor {
  name: string;
  /** アバターの画像。無ければ名前の頭文字。 */
  avatarSrc?: string;
  /** 書いた人のページ。渡すと、記事のページで名前をリンクにする。 */
  href?: string;
  /** 紹介。渡すと、記事のページの終わりに「この記事を書いた人」を出す。 */
  bio?: ReactNode;
}

/** 一覧に出す記事（カード 1 枚ぶん）。 */
export interface ArticleSummary {
  id: string;
  title: string;
  href: string;
  image?: { src: string; alt: string };
  category?: string;
  excerpt?: string;
  author?: ArticleAuthor;
  /** 公開日（Date か 'YYYY-MM-DD'）。 */
  date?: Date | string;
  /** 読むのにかかる時間（分）。 */
  readingMinutes?: number;
}

/** カテゴリーやタグへのリンク。 */
export interface ArticleTopic {
  label: string;
  href: string;
}

const card = (article: ArticleSummary, headingLevel: 2 | 3, orientation?: 'horizontal'): ReactNode => (
  <ArticleCard
    key={article.id}
    title={article.title}
    href={article.href}
    image={article.image}
    category={article.category}
    excerpt={article.excerpt}
    author={article.author?.name}
    date={article.date}
    readingMinutes={article.readingMinutes}
    headingLevel={headingLevel}
    orientation={orientation}
    renderLink={(link) => <SiteLink {...link} />}
  />
);

/* -------------------------------------------------------------------------- */
/* ArticleListPage                                                             */
/* -------------------------------------------------------------------------- */

export interface ArticleListPageProps extends PublicPage {
  /** いまのページの記事。新しい順に並べる。ページ分けは利用側（サーバー）で行う。 */
  articles: readonly ArticleSummary[];
  /** 先頭に大きく出す 1 本（最初のページでだけ渡す）。articles には入れない。 */
  featured?: ArticleSummary;
  /** カテゴリーの案内。「すべて」も、利用側が 1 つ目に入れる。 */
  categories?: readonly ArticleTopic[];
  /** いま見ているカテゴリーの行き先。同じ行き先のリンクに aria-current="page" を付ける。 */
  currentCategory?: string;
  /** いまのページ（1 から）。既定 1。 */
  page?: number;
  pageCount?: number;
  /** ページの行き先。ページが 2 つ以上あるときに、ページ送りをリンクで出す（一覧のページは、アドレスで持つ）。 */
  getPageHref?: (page: number) => string;
  /** RSS / Atom のフィードの行き先。 */
  feedHref?: string;
  /** SiteLayout の案内で、いまのページとして示す行き先。 */
  current?: string;
}

const ARTICLE_LIST_LABELS = { articleList: articleListLabels } as const;

/**
 * 記事の一覧（ブログの一覧）。P-54。
 *
 * 見出し（h1）と説明 → フィードへのリンク → カテゴリーの案内（名前のある nav。いまのカテゴリーに aria-current）→
 * 先頭の 1 本（広い器では絵を横に置く）→ 記事のカードの並び（U-55。見出しは h2）→ ページ送り（U-23。リンク）。
 * 記事が 1 本も無ければ、空の状態を出す。
 */
export function ArticleListPage({
  articles,
  featured,
  categories,
  currentCategory,
  page = 1,
  pageCount = 1,
  getPageHref,
  feedHref,
  current,
  title,
  description,
  layout = true,
  className,
  ...rest
}: ArticleListPageProps): ReactNode {
  const { articleList: a } = useTemplateLabels(ARTICLE_LIST_LABELS);
  const phrase = usePhrase();
  const empty = articles.length === 0 && !featured;
  return (
    <WithSiteLayout layout={layout} current={current} className={className} data={domPassthrough(rest, 'ArticleListPage')}>
      <div className="g-articles">
        <header className="g-public-header">
          <h1 className="g-public-title">{phrase(title ?? a.title)}</h1>
          {description ? <p className="g-public-description">{phrase(description)}</p> : null}
          {feedHref ? (
            <p className="g-articles-feed">
              <SiteLink href={feedHref} className="g-auth-link">
                {phrase(a.subscribe)}
              </SiteLink>
            </p>
          ) : null}
        </header>
        {categories && categories.length > 0 ? (
          <nav className="g-articles-categories" aria-label={a.categories}>
            <ul role="list">
              {categories.map((category) => (
                <li key={category.href}>
                  <SiteLink href={category.href} className="g-articles-category" aria-current={category.href === currentCategory ? 'page' : undefined}>
                    {phrase(category.label)}
                  </SiteLink>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        {empty ? <EmptyState title={a.emptyTitle} description={a.emptyDescription} /> : null}
        {featured ? <div className="g-articles-featured">{card(featured, 2, 'horizontal')}</div> : null}
        {articles.length > 0 ? <ArticleGrid>{articles.map((article) => card(article, 2))}</ArticleGrid> : null}
        {pageCount > 1 && getPageHref ? <Pagination count={pageCount} page={page} getHref={getPageHref} /> : null}
      </div>
    </WithSiteLayout>
  );
}

/* -------------------------------------------------------------------------- */
/* ArticlePage                                                                 */
/* -------------------------------------------------------------------------- */

export interface ArticleCover {
  src: string;
  /** 絵の説明。飾りなら空。 */
  alt: string;
  /** 絵の下の説明（出典・撮影者）。 */
  caption?: ReactNode;
  /** 絵の比率（「16 / 9」）。既定 16 / 9。 */
  ratio?: string;
}

export interface ArticlePageProps extends Omit<PublicPage, 'title'> {
  title: ReactNode;
  /** 題の上に出すカテゴリー（一覧へ戻る道にもなる）。 */
  category?: ArticleTopic;
  author?: ArticleAuthor;
  /** 公開日（Date か 'YYYY-MM-DD'）。 */
  published?: Date | string;
  /** 更新日。公開日と違うときに渡す。 */
  updated?: Date | string;
  /** 読むのにかかる時間（分）。 */
  readingMinutes?: number;
  cover?: ArticleCover;
  /** 目次（本文の見出し）。2 つ以上あるときに出す。リッチテキストの本文なら richTextOutline で作れる。 */
  toc?: readonly TocItem[];
  /** 本文。見出しは h2 から。 */
  children: ReactNode;
  tags?: readonly ArticleTopic[];
  previous?: PagerLink;
  next?: PagerLink;
  /** 関連する記事（カードで並べる）。 */
  related?: readonly ArticleSummary[];
  /** SiteLayout の案内で、いまのページとして示す行き先。 */
  current?: string;
}

const ARTICLE_LABELS = { article: articleLabels } as const;

/**
 * 記事。P-55。
 *
 * article の中に、カテゴリー → 題（h1）→ リード → 書いた人・公開日・更新日（time 要素）・読む時間 → 絵（figure）→
 * 目次（U-54）→ 本文 → タグ → 書いた人の紹介。その後に、前後の記事の案内と、関連する記事を置く。
 * 本文の行の長さは読みやすい幅に抑え、器が広ければ目次を横に置いて付いてこさせる。印刷では目次と案内を省く。
 */
export function ArticlePage({
  title,
  description,
  category,
  author,
  published,
  updated,
  readingMinutes,
  cover,
  toc,
  children,
  tags,
  previous,
  next,
  related,
  current,
  layout = true,
  className,
  ...rest
}: ArticlePageProps): ReactNode {
  const labels = useTemplateLabels(ARTICLE_LABELS);
  const gassan = useLabels();
  const timeZone = useTimeZone();
  const phrase = usePhrase();
  const base = useId();
  const { article: a } = labels;
  const showToc = toc !== undefined && toc.length >= 2;
  const dates = [
    published ? { label: a.published, ...formatDate(published, labels.locale, timeZone) } : null,
    updated ? { label: a.updated, ...formatDate(updated, labels.locale, timeZone) } : null,
  ].filter((item): item is { label: string; text: string; iso: string } => item !== null);
  const hasMeta = dates.length > 0 || readingMinutes !== undefined;
  const hasRelated = related !== undefined && related.length > 0;

  return (
    <WithSiteLayout layout={layout} current={current} className={className} data={domPassthrough(rest, 'ArticlePage')}>
      <article className="g-article" data-toc={showToc ? '' : undefined}>
        <header className="g-article-header">
          {category ? (
            <p className="g-article-category">
              <SiteLink href={category.href} className="g-auth-link">
                {phrase(category.label)}
              </SiteLink>
            </p>
          ) : null}
          <h1 className="g-article-title">{phrase(title)}</h1>
          {description ? <p className="g-article-lead">{phrase(description)}</p> : null}
          {author || hasMeta ? (
            <div className="g-article-byline">
              {author ? (
                <p className="g-article-author">
                  <span aria-hidden="true">
                    <Avatar name={author.name} src={author.avatarSrc} size="sm" />
                  </span>
                  {author.href ? (
                    <SiteLink href={author.href} className="g-auth-link">
                      {author.name}
                    </SiteLink>
                  ) : (
                    <span>{author.name}</span>
                  )}
                </p>
              ) : null}
              {hasMeta ? (
                <ul className="g-article-meta" role="list">
                  {dates.map((item) => (
                    <li key={item.label}>
                      {phrase(item.label)} <time dateTime={item.iso}>{item.text}</time>
                    </li>
                  ))}
                  {readingMinutes === undefined ? null : <li>{phrase(gassan.readingTime(readingMinutes))}</li>}
                </ul>
              ) : null}
            </div>
          ) : null}
          {cover ? (
            <figure className="g-article-cover" style={cover.ratio ? ({ '--g-ratio': cover.ratio } as CSSProperties) : undefined}>
              <img src={cover.src} alt={cover.alt} decoding="async" />
              {cover.caption ? <figcaption>{phrase(cover.caption)}</figcaption> : null}
            </figure>
          ) : null}
        </header>
        {showToc ? <TableOfContents className="g-article-toc" items={toc} /> : null}
        <div className="g-article-body g-prose">{phrase(children)}</div>
        {(tags && tags.length > 0) || author?.bio ? (
          <footer className="g-article-footer">
            {tags && tags.length > 0 ? (
              <ul className="g-article-tags" role="list" aria-label={a.tags}>
                {tags.map((tag) => (
                  <li key={tag.href}>
                    <SiteLink href={tag.href} className="g-article-tag">
                      {phrase(tag.label)}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            ) : null}
            {author?.bio ? (
              <section className="g-article-about" aria-labelledby={`${base}-author`}>
                <span aria-hidden="true">
                  <Avatar name={author.name} src={author.avatarSrc} size="lg" />
                </span>
                <div className="g-article-about-text">
                  <h2 id={`${base}-author`} className="g-article-about-title">
                    {phrase(a.author)}
                  </h2>
                  <p className="g-article-about-name">{author.name}</p>
                  <div className="g-article-about-bio">{phrase(author.bio)}</div>
                </div>
              </section>
            ) : null}
          </footer>
        ) : null}
      </article>
      {previous || next || hasRelated ? (
        <div className="g-article-after">
          <Pager previous={previous} next={next} label={a.pager} previousLabel={a.previous} nextLabel={a.next} />
          {hasRelated ? (
            <section className="g-article-related" aria-labelledby={`${base}-related`}>
              <h2 id={`${base}-related`} className="g-article-related-title">
                {phrase(a.related)}
              </h2>
              <ArticleGrid aria-labelledby={`${base}-related`}>{related.map((article) => card(article, 3))}</ArticleGrid>
            </section>
          ) : null}
        </div>
      ) : null}
    </WithSiteLayout>
  );
}
