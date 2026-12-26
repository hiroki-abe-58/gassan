import { Children, useId, type CSSProperties, type ReactNode } from 'react';

import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { usePhrase } from './phrase';
import { formatDate } from './templates/form';
import { useTimeZone } from './templates/site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

type HeadingLevel = 2 | 3 | 4 | 5 | 6;

export interface ArticleCardProps extends DataAttributes {
  /** 記事の題。カードの見出しで、記事のページへのリンクになる。 */
  title: ReactNode;
  href: string;
  /** 記事の絵。題が同じことを言っているなら、alt は空でよい。 */
  image?: { src: string; alt: string };
  /** 絵の比率（「16 / 9」「4 / 3」）。既定 16 / 9。絵はこの形に合わせて切り抜く。 */
  ratio?: string;
  /** 題の上の小さい語（カテゴリー・連載の名前）。 */
  category?: ReactNode;
  /** 抜き出し（リード文）。3 行までで切る。 */
  excerpt?: ReactNode;
  /** 書いた人の名前。 */
  author?: string;
  /** 公開日（Date か 'YYYY-MM-DD'）。time 要素で書く。 */
  date?: Date | string;
  /** 読むのにかかる時間（分）。 */
  readingMinutes?: number;
  /** 'horizontal' は、器が広ければ絵を横に置く（先頭に大きく出す 1 本）。既定 'vertical'。 */
  orientation?: 'vertical' | 'horizontal';
  /** 見出しの段。既定 3。 */
  headingLevel?: HeadingLevel;
  /** リンクの描き方。ルーターのリンクで送るときに渡す（受け取ったものを、そのままリンクに渡す）。既定は a。 */
  renderLink?: (link: { className: string; href: string; children: ReactNode }) => ReactNode;
  className?: string;
}

/**
 * 記事のカード。U-55。
 *
 * article（名前は題）の中に、絵 → カテゴリー → 題（リンク）→ 抜き出し → 書いた人・公開日・読む時間の順に並べる。
 * 題のリンクの当たりをカードいっぱいに広げる（カードの中に、ほかの押せるものは置かない）。
 * 公開日は time 要素で、SiteProvider の timeZone で書く（日付だけの文字列は、そのままの日）。
 */
export function ArticleCard({
  title,
  href,
  image,
  ratio,
  category,
  excerpt,
  author,
  date,
  readingMinutes,
  orientation = 'vertical',
  headingLevel = 3,
  renderLink,
  className,
  ...rest
}: ArticleCardProps): ReactNode {
  const labels = useLabels();
  const timeZone = useTimeZone();
  const phrase = usePhrase();
  const titleId = `${useId()}-title`;
  const Heading = `h${String(headingLevel)}` as 'h3';
  const link = { className: 'g-article-card-link', href, children: phrase(title) };
  const published = date === undefined ? null : formatDate(date, labels.locale, timeZone);
  const hasMeta = author !== undefined || published !== null || readingMinutes !== undefined;
  return (
    <article {...domPassthrough(rest, 'ArticleCard')} className={cx('g-article-card', className)} data-orientation={orientation} aria-labelledby={titleId}>
      <div className="g-article-card-body">
        {image ? (
          <div className="g-article-card-media" style={ratio ? ({ '--g-ratio': ratio } as CSSProperties) : undefined}>
            <img className="g-article-card-image" src={image.src} alt={image.alt} loading="lazy" decoding="async" />
          </div>
        ) : null}
        <div className="g-article-card-text">
          {category ? <p className="g-article-card-category">{phrase(category)}</p> : null}
          <Heading id={titleId} className="g-article-card-title">
            {renderLink ? renderLink(link) : <a {...link} />}
          </Heading>
          {excerpt ? <p className="g-article-card-excerpt">{phrase(excerpt)}</p> : null}
          {hasMeta ? (
            <ul className="g-article-card-meta" role="list">
              {author === undefined ? null : <li>{author}</li>}
              {published ? (
                <li>
                  <time dateTime={published.iso}>{published.text}</time>
                </li>
              ) : null}
              {readingMinutes === undefined ? null : <li>{labels.readingTime(readingMinutes)}</li>}
            </ul>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export interface ArticleGridProps extends DataAttributes {
  /** ArticleCard を並べる。1 つずつ一覧の項目にする。 */
  children: ReactNode;
  /** 一覧の名前。見出しがあれば aria-labelledby で結ぶ。 */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
}

/** 記事のカードの並び。器の幅に入るだけの列に並べる（狭い器では 1 列）。U-55。 */
export function ArticleGrid({ children, className, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...rest }: ArticleGridProps): ReactNode {
  return (
    // Safari は list-style: none の ul を一覧として読まないので、役割を書く
    <ul {...domPassthrough(rest, 'ArticleGrid')} className={cx('g-article-cards', className)} role="list" aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
      {Children.map(children, (child) => (child === null || child === undefined || typeof child === 'boolean' ? null : <li>{child}</li>))}
    </ul>
  );
}
