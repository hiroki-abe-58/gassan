import { Children, useId, type CSSProperties, type ReactNode } from 'react';

import { Icon } from './internal/icons';
import { domPassthrough, type DataAttributes } from './internal/passthrough';
import { useLabels } from './labels';
import { usePhrase } from './phrase';

type HeadingLevel = 2 | 3 | 4 | 5 | 6;

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/* -------------------------------------------------------------------------- */
/* Price                                                                      */
/* -------------------------------------------------------------------------- */

export interface PriceProps extends DataAttributes {
  /** 金額。通貨の主な単位で渡す（円なら円、ドルならドル）。 */
  amount: number;
  /** 通貨（ISO 4217）。既定 'JPY'。小数の桁は通貨で決まる。 */
  currency?: string;
  /** 値引きの前の金額。amount より大きいときだけ、取り消し線で添える。 */
  compareAt?: number;
  /** 金額の後ろに添える語（「税込」「/ 月」「〜」）。 */
  note?: ReactNode;
  /** 既定 'md'。一覧では 'sm'、商品のページの主な価格は 'lg'。 */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * 価格の表示。U-51。
 *
 * 金額は、文言の言語（labels.locale）の書き方にする（桁の区切りと通貨の印は Intl が決める）。
 * 値引きの前の金額を添えるときは、取り消し線だけに頼らない。取り消し線は読み上げられないので、
 * 「現在の価格」「通常価格」を見えない文で言い分ける（そのまま読むと、金額が 2 つ続くだけになる）。
 * いまの価格を先に置く（先に読まれ、目にも先に入る）。値引きは、色ではなく、太さと取り消し線で示す。
 */
export function Price({ amount, currency = 'JPY', compareAt, note, size = 'md', className, ...rest }: PriceProps): ReactNode {
  const labels = useLabels();
  const phrase = usePhrase();
  const money = new Intl.NumberFormat(labels.locale, { style: 'currency', currency });
  const reduced = compareAt !== undefined && compareAt > amount;
  return (
    <span {...domPassthrough(rest, 'Price')} className={cx('g-price', className)} data-size={size}>
      {reduced ? <span className="g-sr-only">{labels.priceNow} </span> : null}
      <span className="g-price-now">{money.format(amount)}</span>
      {note ? <span className="g-price-note">{phrase(note)}</span> : null}
      {reduced ? (
        <>
          <span className="g-sr-only"> {labels.priceWas} </span>
          <s className="g-price-was">{money.format(compareAt)}</s>
        </>
      ) : null}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* RatingStars                                                                */
/* -------------------------------------------------------------------------- */

export interface RatingStarsProps extends DataAttributes {
  /** 評価（0 から max まで。小数でよい）。 */
  value: number;
  /** 段階の数。既定 5。 */
  max?: number;
  /** 評価の数。渡すと、星の後ろに「(128)」と添える。 */
  count?: number;
  /** 評価の数字も見せる（「4.2」）。 */
  showValue?: boolean;
  /** 既定 'md'。一覧では 'sm'。 */
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * 評価の表示。U-52。入力は Modal.Rating（I-09）。
 *
 * 全体を 1 つの絵（role="img"）にして、名前で「5段階中4.2（128件の評価）」と伝える（星の絵と数字を
 * ばらばらに読ませない）。星は、空の星の列の上に、塗った星の列を評価の割合の幅だけ重ねて描く
 * （4.2 なら 5 つのうち 84%。右から左の言語では、右から塗る）。
 */
export function RatingStars({ value, max = 5, count, showValue = false, size = 'md', className, ...rest }: RatingStarsProps): ReactNode {
  const labels = useLabels();
  // 数でない評価（評価が 0 件の平均は 0 / 0）は 0 にする（名前と数字に「NaN」と書かない）
  const rating = Number.isNaN(value) ? 0 : Math.min(Math.max(value, 0), max);
  const number = (digits: number): string => new Intl.NumberFormat(labels.locale, { minimumFractionDigits: digits, maximumFractionDigits: 1 }).format(rating);
  const stars = Array.from({ length: max }, (_, index) => <Icon key={index} name="star" />);
  return (
    <span {...domPassthrough(rest, 'RatingStars')} className={cx('g-stars', className)} data-size={size} role="img" aria-label={labels.ratingOf(number(0), max, count)}>
      <span className="g-stars-track">
        {stars}
        <span className="g-stars-fill" style={{ inlineSize: `${String(Math.round((rating / max) * 1000) / 10)}%` }}>
          {stars}
        </span>
      </span>
      {showValue ? <span className="g-stars-value">{number(1)}</span> : null}
      {count === undefined ? null : <span className="g-stars-count">({count.toLocaleString(labels.locale)})</span>}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* ProductCard / ProductGrid                                                  */
/* -------------------------------------------------------------------------- */

export interface ProductCardProps extends DataAttributes {
  /** 商品の名前。カードの見出しで、商品のページへのリンクになる。 */
  name: ReactNode;
  href: string;
  /** 商品の絵。名前が同じことを言っているなら、alt は空でよい。 */
  image: { src: string; alt: string };
  /** 絵の比率（「1 / 1」「4 / 5」）。既定 1 / 1。絵はこの形に合わせて切り抜く。 */
  ratio?: string;
  /** 名前の上の小さい語（ブランド・分類）。 */
  meta?: ReactNode;
  /** 印（Badge。「セール」「新着」「在庫なし」）。 */
  badges?: ReactNode;
  /** 評価（RatingStars）。 */
  rating?: ReactNode;
  /** 価格（Price）。 */
  price?: ReactNode;
  /** 下に置く操作（「カートに入れる」）。リンクより上で押せる。 */
  actions?: ReactNode;
  /** 見出しの段。既定 3。 */
  headingLevel?: HeadingLevel;
  /** リンクの描き方。ルーターのリンクで送るときに渡す（受け取ったものを、そのままリンクに渡す）。既定は a。 */
  renderLink?: (link: { className: string; href: string; children: ReactNode }) => ReactNode;
  className?: string;
}

/**
 * 商品のカード。U-53。
 *
 * 並びは 絵 → 印 → 補足 → 名前 → 評価 → 価格 → 操作 で、読み上げとキーの順も同じにする（印は、絵の角に重ねて見せる）。
 * リンクは名前だけに置き、当たりをカードいっぱいに広げる（カード全体を a で包まない。名前が中身の全部になり、
 * 中の操作が入れ子の対話要素になる）。絵は、名前のリンクと同じ行き先なので、別のリンクにしない。
 * 絵は遅れて読み込み（一覧には何十枚も並ぶ）、比率で場所を先に確保する。
 */
export function ProductCard({ name, href, image, ratio, meta, badges, rating, price, actions, headingLevel = 3, renderLink, className, ...rest }: ProductCardProps): ReactNode {
  const phrase = usePhrase();
  const titleId = `${useId()}-name`;
  const Heading = `h${String(headingLevel)}` as 'h3';
  const link = { className: 'g-product-link', href, children: phrase(name) };
  return (
    <article {...domPassthrough(rest, 'ProductCard')} className={cx('g-product', className)} aria-labelledby={titleId}>
      <div className="g-product-media" style={ratio ? ({ '--g-ratio': ratio } as CSSProperties) : undefined}>
        <img className="g-product-image" src={image.src} alt={image.alt} loading="lazy" decoding="async" />
      </div>
      {badges ? <div className="g-product-badges">{badges}</div> : null}
      {meta ? <p className="g-product-meta">{phrase(meta)}</p> : null}
      <Heading id={titleId} className="g-product-name">
        {renderLink ? renderLink(link) : <a {...link} />}
      </Heading>
      {rating ? <div className="g-product-rating">{rating}</div> : null}
      {price ? <div className="g-product-price">{price}</div> : null}
      {actions ? <div className="g-product-actions">{actions}</div> : null}
    </article>
  );
}

export interface ProductGridProps extends DataAttributes {
  /** 商品のカード。1 つずつ、一覧の項目になる。 */
  children: ReactNode;
  /** 一覧の名前（「関連する商品」）。見出しがあるなら aria-labelledby で渡す。 */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
}

/**
 * 商品のカードの並び。U-53。ul にして、いくつあるかを読み上げで伝える。
 * 列の数は器の幅で決まる（狭い画面で 2 列、広い器で 4 列まで。カードの幅は、器の 22% と 8.5rem の大きい方から）。
 */
export function ProductGrid({ children, className, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, ...rest }: ProductGridProps): ReactNode {
  return (
    // Safari は list-style: none の ul を一覧として読まないので、役割を書く
    <ul {...domPassthrough(rest, 'ProductGrid')} className={cx('g-products', className)} role="list" aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
      {Children.map(children, (child) => (child === null || child === undefined || typeof child === 'boolean' ? null : <li>{child}</li>))}
    </ul>
  );
}
