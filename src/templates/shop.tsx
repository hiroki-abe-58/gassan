import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';

import { Button } from '../button';
import { RadioCards } from '../choices';
import { Badge, DescriptionList, EmptyState, type DescriptionItem, type StatusTone } from '../display';
import { ModalField, ModalFieldset } from '../fields';
import { ImageViewer, type ViewerImage } from '../image-viewer';
import { ModalNumberField } from '../inputs';
import { clampToStep } from '../internal/controllable';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { ModalNativeSelect } from '../native-select';
import { Breadcrumbs, Pagination, type BreadcrumbItem } from '../navigation';
import { PageHeader } from '../page-header';
import { usePhrase } from '../phrase';
import { Price, ProductCard, ProductGrid, RatingStars } from '../product';
import { FACETS_WIDE, FacetSheet, Facets, countFacets, useResultsFocus, type FacetValue, type SearchFacet } from './facets';
import { formatDate, runAction, type SubmitResult } from './form';
import { commonLabels, productDetailLabels, productListLabels, searchResultsLabels } from './labels';
import { useCloseWhenWide, useNotice } from './page-parts';
import { SiteLink, useTemplateLabels, useTimeZone } from './site';
import { jumpTo } from './site-layout';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/* -------------------------------------------------------------------------- */
/* 商品のカードの並び（一覧と、詳細の「関連する商品」で共有する）                  */
/* -------------------------------------------------------------------------- */

export interface ProductRating {
  /** 評価の平均（0〜5）。 */
  value: number;
  /** 評価の数。 */
  count?: number;
}

export interface ShopProduct {
  id: string;
  name: string;
  href: string;
  /** 商品の絵。名前が同じことを言っているなら、alt は空でよい。 */
  image: { src: string; alt: string };
  /** 価格。 */
  price: number;
  /** 値引きの前の価格。price より大きいときだけ、取り消し線で添える。 */
  compareAt?: number;
  /** 名前の上の小さい語（ブランド・分類）。 */
  meta?: string;
  rating?: ProductRating;
  /** 印（「新着」「セール」）。 */
  badges?: readonly { label: string; tone?: StatusTone }[];
  /** 在庫が無い。印を付ける（商品のページへは行ける）。 */
  soldOut?: boolean;
}

interface ProductCardsProps {
  products: readonly ShopProduct[];
  currency: string;
  priceNote: string | undefined;
  ratio: string | undefined;
  soldOutLabel: string;
  /** 並びの名前になる見出しの id。 */
  labelledBy: string;
}

function ProductCards({ products, currency, priceNote, ratio, soldOutLabel, labelledBy }: ProductCardsProps): ReactNode {
  return (
    <ProductGrid aria-labelledby={labelledBy}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          name={product.name}
          href={product.href}
          image={product.image}
          ratio={ratio}
          meta={product.meta}
          badges={
            product.badges?.length || product.soldOut ? (
              <>
                {product.badges?.map((badge) => (
                  <Badge key={badge.label} tone={badge.tone ?? 'accent'}>
                    {badge.label}
                  </Badge>
                ))}
                {product.soldOut ? <Badge>{soldOutLabel}</Badge> : null}
              </>
            ) : undefined
          }
          rating={product.rating ? <RatingStars value={product.rating.value} count={product.rating.count} size="sm" /> : undefined}
          price={<Price amount={product.price} compareAt={product.compareAt} currency={currency} note={priceNote} size="sm" />}
          renderLink={(link) => <SiteLink {...link} />}
        />
      ))}
    </ProductGrid>
  );
}

/* -------------------------------------------------------------------------- */
/* ProductListPage                                                            */
/* -------------------------------------------------------------------------- */

export interface ProductListQuery {
  /** 絞り込み（facet の id ごとの、選んだ value）。 */
  facets: FacetValue;
  /** 並び順（sortOptions の value）。 */
  sort: string;
  /** ページ（1 から）。絞り込みか並び順を変えると 1 に戻す。 */
  page: number;
}

export interface ProductListPageProps extends DataAttributes {
  /** ページの見出し（分類の名前など）。 */
  title: ReactNode;
  description?: ReactNode;
  breadcrumbs?: readonly BreadcrumbItem[];
  /** いまのページの商品。絞り込み・並べ替え・ページ分けは利用側（サーバー）で行う。 */
  products: readonly ShopProduct[];
  /** 当てはまった数（全ページの合計）。 */
  total: number;
  query: ProductListQuery;
  onQueryChange: (query: ProductListQuery) => void;
  pageCount?: number;
  /** 渡すとページをリンクで送る（URL でページを持つとき）。渡さなければボタンで送り、商品の見出しへフォーカスを移す。 */
  getPageHref?: (page: number) => string;
  facets?: readonly SearchFacet[];
  /** 並び順の選択肢。渡さなければ欄を出さない。 */
  sortOptions?: readonly { value: string; label: string }[];
  /** 読み込み中。件数を空にし、商品の並びを aria-busy にする（読み込み終えたら件数を読み上げ直す）。 */
  loading?: boolean;
  /** 通貨（ISO 4217）。既定 'JPY'。 */
  currency?: string;
  /** 価格の後ろに添える語（「税込」）。 */
  priceNote?: string;
  /** 絵の比率（「1 / 1」「4 / 5」）。既定 1 / 1。 */
  ratio?: string;
  className?: string;
}

const LIST_LABELS = { searchResults: searchResultsLabels, productList: productListLabels } as const;

/**
 * 商品の一覧。P-47。中身だけを描く（外枠は利用側が包む）。
 *
 * 絞り込みは検索結果（P-40）と同じ部品で、器が広ければ左の列に、狭ければ「絞り込み」のボタンから開く面に出す
 * （送らずにすぐ効く）。帯には件数（role="status"）と並び順（ネイティブの select。スマートフォンでは標準のピッカー）
 * を置く。商品は名前のある一覧（U-53）で、列の数は器の幅で決まる。当てはまる商品が無ければ、絞り込みを外す道を出す。
 */
export function ProductListPage({
  title,
  description,
  breadcrumbs,
  products,
  total,
  query,
  onQueryChange,
  pageCount = 1,
  getPageHref,
  facets,
  sortOptions,
  loading = false,
  currency = 'JPY',
  priceNote,
  ratio,
  className,
  ...rest
}: ProductListPageProps): ReactNode {
  const { searchResults: r, productList: p } = useTemplateLabels(LIST_LABELS);
  const phrase = usePhrase();
  const base = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  useCloseWhenWide(rootRef, sheetOpen, setSheetOpen, FACETS_WIDE);
  const { headingRef, focusNext } = useResultsFocus(query.page);
  const selected = countFacets(query.facets);
  const hasFacets = facets !== undefined && facets.length > 0;
  const changeFacets = (next: FacetValue): void => onQueryChange({ ...query, facets: next, page: 1 });
  const count = p.count(total);

  let body: ReactNode;
  if (total === 0 && !loading) {
    body =
      selected > 0 ? (
        <EmptyState
          headingLevel={3}
          title={p.noMatchTitle}
          description={p.noMatchDescription}
          actions={
            <Button
              onClick={() => {
                changeFacets({});
                // 押したボタンは消えるので、商品の見出しへ移す
                headingRef.current?.focus();
              }}
            >
              {r.clearFilters}
            </Button>
          }
        />
      ) : (
        <EmptyState headingLevel={3} title={p.emptyTitle} />
      );
  } else {
    body = <ProductCards products={products} currency={currency} priceNote={priceNote} ratio={ratio} soldOutLabel={p.soldOut} labelledBy={`${base}-products`} />;
  }

  return (
    <div {...domPassthrough(rest, 'ProductListPage')} ref={rootRef} className={cx('g-results g-shop-list', className)}>
      <PageHeader title={title} description={description} breadcrumbs={breadcrumbs} />
      <div className="g-results-bar g-shop-bar">
        <p className="g-results-count" role="status">
          {loading ? null : phrase(count)}
        </p>
        {hasFacets ? (
          <Button className="g-results-filter-button" aria-haspopup="dialog" aria-expanded={sheetOpen} onClick={() => setSheetOpen(true)}>
            {r.filtersCount(selected)}
          </Button>
        ) : null}
        {sortOptions && sortOptions.length > 0 ? (
          <ModalNativeSelect
            className="g-shop-sort"
            aria-label={p.sort}
            options={sortOptions}
            value={query.sort}
            onChange={(event) => onQueryChange({ ...query, sort: event.target.value, page: 1 })}
          />
        ) : null}
      </div>
      <div className="g-results-layout">
        {hasFacets ? (
          <section className="g-results-facets" aria-labelledby={`${base}-facets`}>
            <h2 id={`${base}-facets`} className="g-results-heading">
              {phrase(r.filters)}
            </h2>
            <Facets facets={facets} value={query.facets} onChange={changeFacets} />
          </section>
        ) : null}
        <section className="g-results-main" aria-labelledby={`${base}-products`} aria-busy={loading || undefined}>
          <h2 id={`${base}-products`} ref={headingRef} tabIndex={-1} className="g-results-heading">
            {phrase(p.products)}
          </h2>
          {body}
          {pageCount > 1 && total > 0 ? (
            <Pagination
              count={pageCount}
              page={query.page}
              getHref={getPageHref}
              onPageChange={(page) => {
                // リンクで送るなら、フォーカスはアプリ（ルーター）に任せる
                if (!getPageHref) focusNext(page);
                onQueryChange({ ...query, page });
              }}
            />
          ) : null}
        </section>
      </div>
      {hasFacets ? (
        <FacetSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          title={r.filters}
          status={loading ? null : count}
          clearLabel={r.clearFilters}
          showLabel={r.showResults(total)}
          facets={facets}
          value={query.facets}
          onChange={changeFacets}
        />
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* ProductDetailPage                                                          */
/* -------------------------------------------------------------------------- */

export interface ProductOptionGroup {
  id: string;
  /** 束の名前（「色」「サイズ」）。 */
  label: string;
  options: readonly {
    value: string;
    label: string;
    /** 色の見本（CSS の色）。飾りなので、色の名前は label に書く。 */
    swatch?: string;
    /** 選べない（この組み合わせは在庫が無い、など）。 */
    disabled?: boolean;
  }[];
}

/** 選んだもの（束の id ごとの value）。 */
export type ProductOptionValues = Readonly<Record<string, string>>;

export interface ProductReview {
  id: string;
  author: string;
  /** 評価（0〜5）。 */
  rating: number;
  date: Date | string;
  title?: string;
  body: string;
}

export type ProductStock = 'in' | 'low' | 'out';

export interface ProductDetailPageProps extends DataAttributes {
  name: string;
  breadcrumbs?: readonly BreadcrumbItem[];
  /** 商品の写真。1 枚目から見せる。2 枚以上あると、サムネイルで切り替えられる。押すとビューア（U-49）で拡大できる。 */
  images: readonly ViewerImage[];
  /** 写真の比率（「1 / 1」「4 / 5」）。既定 1 / 1。 */
  ratio?: string;
  /** 名前の上の小さい語（ブランド・分類）。 */
  meta?: ReactNode;
  /** 印（Badge。「新着」「セール」）。 */
  badges?: ReactNode;
  rating?: ProductRating;
  /** 価格。選んだものによって変わるなら、onOptionsChange を受けて渡し直す。 */
  price: number;
  compareAt?: number;
  /** 通貨（ISO 4217）。既定 'JPY'。 */
  currency?: string;
  /** 価格の後ろに添える語（「税込」）。 */
  priceNote?: string;
  /** 選ぶもの（色・サイズ）。どれも選んでからでないと、カートに入れられない。選んだあとで選べなくなった選択肢（disabled）は、選んでいないものとして扱う。 */
  options?: readonly ProductOptionGroup[];
  /** 初めから選んでおくもの。 */
  defaultOptions?: ProductOptionValues;
  /** 選んだものが変わったとき（価格・在庫・写真・選べない選択肢を、選んだものに合わせて渡し直す）。前に選んだものは、選べなくなっても入ったまま渡る。 */
  onOptionsChange?: (values: ProductOptionValues) => void;
  /** 在庫の状態。'out' の間は、カートに入れられない（ボタンは押せないまま残し、理由を読ませる）。 */
  stock?: ProductStock;
  /** 一度に買える数の上限。 */
  maxQuantity?: number;
  /** カートに入れる。失敗は { error } で返す（投げても同じ文を出す）。 */
  onAddToCart: (item: { options: ProductOptionValues; quantity: number }) => SubmitResult | Promise<SubmitResult>;
  /** カートのページ。渡すと、入れた知らせに「カートを見る」を添える。 */
  cartHref?: string;
  /** カートに入れるボタンの下に置く注記（送料・返品の案内など）。控えめな小さい文字で出る。 */
  children?: ReactNode;
  /** 商品の説明。文字列なら段落にする（整えた本文は、要素で渡す）。 */
  description?: ReactNode;
  /** 仕様（素材・寸法など）。 */
  specs?: readonly DescriptionItem[];
  /** レビュー（新しい順など、見せる分だけ）。渡すと節を出す（空の配列なら「まだありません」）。 */
  reviews?: readonly ProductReview[];
  /** レビューを全部見るページ。 */
  reviewsHref?: string;
  /** 関連する商品。 */
  related?: readonly ShopProduct[];
  className?: string;
}

const DETAIL_LABELS = { common: commonLabels, productList: productListLabels, productDetail: productDetailLabels } as const;

const STOCK_TONE = { in: 'success', low: 'warning', out: 'neutral' } as const;

/**
 * 商品の詳細。P-48。中身だけを描く（外枠は利用側が包む）。
 *
 * 並びは、写真 → 名前（h1）→ 評価 → 価格 → 選ぶもの → 数量 → 在庫 → カートに入れる → 説明・仕様・レビュー・
 * 関連する商品。器が広ければ、写真を左、買うための欄を右に並べる（順は変えない）。
 * 写真は、大きい 1 枚（押すとビューアで拡大）と、サムネイル（押すと大きい 1 枚が替わる）。選ぶものは radio の束
 * （I-44 の chip）で、選ばずに送ると、束ごとにエラーを出して最初の束へフォーカスを移す。カートに入れた結果は、
 * ボタンのすぐ下の知らせ（role="status"。失敗は role="alert"）で伝え、ページは移らない。
 */
export function ProductDetailPage({
  name,
  breadcrumbs,
  images,
  ratio,
  meta,
  badges,
  rating,
  price,
  compareAt,
  currency = 'JPY',
  priceNote,
  options = [],
  defaultOptions,
  onOptionsChange,
  stock,
  maxQuantity,
  onAddToCart,
  cartHref,
  children,
  description,
  specs,
  reviews,
  reviewsHref,
  related,
  className,
  ...rest
}: ProductDetailPageProps): ReactNode {
  const labels = useTemplateLabels(DETAIL_LABELS);
  const { common, productList: p, productDetail: d } = labels;
  const phrase = usePhrase();
  const timeZone = useTimeZone();
  const base = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const { notice, report } = useNotice();

  // 写真の組が替わったら（色を選んだ、など）、1 枚目から見せる。組は src の並びで見分ける（配列を毎回作り直しても替わらない）
  const imageSet = images.map((image) => image.src).join('\n');
  const [shown, setShown] = useState({ imageSet, index: 0 });
  const index = shown.imageSet === imageSet ? Math.min(shown.index, images.length - 1) : 0;
  const setIndex = (next: number): void => setShown({ imageSet, index: next });
  const [viewerOpen, setViewerOpen] = useState(false);
  const current = images[index];

  const [chosen, setChosen] = useState<ProductOptionValues>(defaultOptions ?? {});
  // 選んだあとで選べなくなったもの（色を替えたら、そのサイズが無い）は、選んでいないものとして扱い、選び直してもらう。
  // chosen には残すので、選べる色に戻せば、前に選んだサイズも戻る
  const picked: Record<string, string> = {};
  for (const group of options) {
    const value = chosen[group.id];
    if (value !== undefined && group.options.some((option) => option.value === value && !option.disabled)) picked[group.id] = value;
  }
  const [quantity, setQuantity] = useState<number | null>(1);
  const [pending, setPending] = useState(false);
  // 選ばずに送った回数。送るたびに、選んでいない最初の束へフォーカスを移す
  const [attempts, setAttempts] = useState(0);
  const missing = options.filter((group) => picked[group.id] === undefined);
  useEffect(() => {
    if (attempts > 0) formRef.current?.querySelector<HTMLElement>('fieldset[data-invalid] input:not(:disabled)')?.focus();
  }, [attempts]);

  const soldOut = stock === 'out';
  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending || soldOut) return;
    if (missing.length > 0) {
      setAttempts((count) => count + 1);
      return;
    }
    // 数量を空にしたまま送ったら、1 つにする。Enter で送ると欄を離れないので、欄が端へ戻す前の数（0・小数・上限の外）が
    // 残っている。欄を離れたあとで上限が下がることもある。ここで 1 から上限までの整数に収める
    const count = clampToStep(quantity ?? 1, 1, maxQuantity ?? Infinity, 1);
    setQuantity(count);
    setPending(true);
    const failure = await runAction(() => onAddToCart({ options: picked, quantity: count }), common.submitFailed);
    setPending(false);
    report(
      failure,
      <>
        {d.added(name)}
        {cartHref ? (
          <>
            {' '}
            <SiteLink href={cartHref}>{d.viewCart}</SiteLink>
          </>
        ) : null}
      </>,
    );
  };

  const section = (key: string, heading: string, body: ReactNode): ReactNode => (
    <section className="g-shop-section" aria-labelledby={`${base}-${key}`}>
      {/* 評価の横のリンクから移ってこられるように、見出しはフォーカスを受け取れる */}
      <h2 id={`${base}-${key}`} tabIndex={-1} className="g-app-subtitle g-shop-heading">
        {phrase(heading)}
      </h2>
      {body}
    </section>
  );

  return (
    <div {...domPassthrough(rest, 'ProductDetailPage')} className={cx('g-shop-item', className)}>
      {breadcrumbs ? <Breadcrumbs items={breadcrumbs} /> : null}
      <div className="g-shop-layout">
        {current ? (
          <div className="g-shop-gallery" role="group" aria-label={d.images} style={ratio ? ({ '--g-ratio': ratio } as CSSProperties) : undefined}>
            <button type="button" className="g-shop-photo" aria-haspopup="dialog" onClick={() => setViewerOpen(true)}>
              <img className="g-shop-photo-image" src={current.src} alt={current.alt} width={current.width} height={current.height} />
              <span className="g-sr-only"> {d.enlarge}</span>
            </button>
            {images.length > 1 ? (
              <ul className="g-shop-thumbs" role="list" aria-label={d.thumbnails}>
                {images.map((image, i) => (
                  <li key={image.src}>
                    <button type="button" className="g-shop-thumb" aria-current={i === index ? 'true' : undefined} onClick={() => setIndex(i)}>
                      <span className="g-sr-only">{d.thumbnail(i + 1)} </span>
                      <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <div className="g-shop-info">
          {badges ? <div className="g-shop-badges">{badges}</div> : null}
          {meta ? <p className="g-shop-meta">{phrase(meta)}</p> : null}
          <h1 className="g-shop-name">{phrase(name)}</h1>
          {rating ? (
            <p className="g-shop-rating">
              <RatingStars value={rating.value} count={rating.count} showValue />
              {reviews ? (
                <a href={`#${base}-reviews`} onClick={(event) => jumpTo(event, `${base}-reviews`)}>
                  {d.toReviews}
                </a>
              ) : null}
            </p>
          ) : null}
          <p className="g-shop-price">
            <Price amount={price} compareAt={compareAt} currency={currency} note={priceNote} size="lg" />
          </p>
          <form ref={formRef} className="g-shop-buy" noValidate onSubmit={(event) => void submit(event)}>
            {options.map((group) => (
              <ModalFieldset
                key={group.id}
                label={group.label}
                required
                requiredBadge={false}
                error={attempts > 0 && picked[group.id] === undefined ? d.chooseOption(group.label) : undefined}
              >
                <RadioCards
                  variant="chip"
                  name={`${base}-${group.id}`}
                  options={group.options}
                  value={picked[group.id] ?? null}
                  onValueChange={(value) => {
                    const next = { ...chosen, [group.id]: value };
                    setChosen(next);
                    onOptionsChange?.(next);
                  }}
                />
              </ModalFieldset>
            ))}
            <ModalField label={d.quantity} required requiredBadge={false} className="g-shop-quantity">
              {(control) => <ModalNumberField {...control} value={quantity} onValueChange={setQuantity} min={1} max={maxQuantity} />}
            </ModalField>
            {stock ? (
              <p className="g-shop-stock" id={`${base}-stock`}>
                <Badge tone={STOCK_TONE[stock]} dot>
                  {{ in: d.inStock, low: d.lowStock, out: d.outOfStock }[stock]}
                </Badge>
              </p>
            ) : null}
            <Button type="submit" variant="primary" size="lg" block loading={pending} aria-disabled={soldOut || undefined} aria-describedby={soldOut ? `${base}-stock` : undefined}>
              {d.addToCart}
            </Button>
            {notice}
          </form>
          {children ? <div className="g-shop-note">{phrase(children)}</div> : null}
        </div>
      </div>
      {description
        ? section('description', d.description, <div className="g-shop-description">{typeof description === 'string' ? <p>{phrase(description)}</p> : description}</div>)
        : null}
      {specs && specs.length > 0 ? section('specs', d.specs, <DescriptionList items={specs} />) : null}
      {reviews
        ? section(
            'reviews',
            d.reviews,
            <>
              {rating ? (
                <p className="g-shop-rating">
                  <RatingStars value={rating.value} showValue />
                  {rating.count === undefined ? null : <span>{d.reviewsCount(rating.count)}</span>}
                </p>
              ) : null}
              {reviews.length === 0 ? (
                <p className="g-shop-empty">{phrase(d.noReviews)}</p>
              ) : (
                // Safari は list-style: none の ul を一覧として読まないので、役割を書く
                <ul className="g-shop-reviews" role="list">
                  {reviews.map((review) => {
                    const date = formatDate(review.date, labels.locale, timeZone);
                    return (
                      <li key={review.id} className="g-shop-review">
                        <RatingStars value={review.rating} size="sm" />
                        {review.title ? <h3 className="g-shop-review-title">{phrase(review.title)}</h3> : null}
                        <p className="g-shop-review-meta">
                          <span>{review.author}</span>
                          <time dateTime={date.iso}>{date.text}</time>
                        </p>
                        <p className="g-shop-review-body">{phrase(review.body)}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
              {reviewsHref ? (
                <p className="g-shop-more">
                  <SiteLink href={reviewsHref}>{d.allReviews}</SiteLink>
                </p>
              ) : null}
            </>,
          )
        : null}
      {related && related.length > 0
        ? section(
            'related',
            d.related,
            <ProductCards products={related} currency={currency} priceNote={priceNote} ratio={ratio} soldOutLabel={p.soldOut} labelledBy={`${base}-related`} />,
          )
        : null}
      {current ? (
        <ImageViewer open={viewerOpen} onOpenChange={(open) => setViewerOpen(open)} label={d.images} images={images} index={index} onIndexChange={setIndex} />
      ) : null}
    </div>
  );
}
