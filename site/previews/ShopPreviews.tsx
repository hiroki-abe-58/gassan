import { useEffect, useState, type ReactNode } from 'react';

import {
  Badge,
  ProductDetailPage,
  ProductListPage,
  SiteLayout,
  type ProductListQuery,
  type ProductOptionValues,
  type ProductStock,
  type SearchFacet,
  type ShopProduct,
} from '@genelab/gassan';

import { fmt, useT } from '../i18n';
import { minutesAgo, preview, wait } from './shared';

type Samples = ReturnType<typeof useT>['shop']['samples'];
type Color = 'white' | 'navy' | 'beige';

interface Item {
  kind: 'shirt' | 'tee' | 'cap' | 'tote' | 'mug' | 'socks';
  color: Color;
  category: 'tops' | 'goods' | 'tableware';
  price: number;
  compareAt?: number;
  rating?: { value: number; count: number };
  badge?: 'new' | 'sale';
  soldOut?: boolean;
}

/** 見本の商品（おすすめ順）。絵は site/public/media/product-<kind>-<color>.svg。 */
const ITEMS: readonly Item[] = [
  { kind: 'shirt', color: 'white', category: 'tops', price: 8800, rating: { value: 4.4, count: 86 }, badge: 'new' },
  { kind: 'tee', color: 'white', category: 'tops', price: 3960, rating: { value: 4.6, count: 212 } },
  { kind: 'tote', color: 'beige', category: 'goods', price: 2640, compareAt: 3300, rating: { value: 4.1, count: 58 }, badge: 'sale' },
  { kind: 'mug', color: 'white', category: 'tableware', price: 1980, rating: { value: 4.8, count: 140 } },
  { kind: 'cap', color: 'navy', category: 'goods', price: 4400, rating: { value: 3.8, count: 17 } },
  { kind: 'shirt', color: 'navy', category: 'tops', price: 8800, rating: { value: 4.5, count: 41 } },
  { kind: 'socks', color: 'white', category: 'goods', price: 1320, rating: { value: 4.3, count: 301 } },
  { kind: 'tee', color: 'navy', category: 'tops', price: 3168, compareAt: 3960, rating: { value: 4.2, count: 97 }, badge: 'sale' },
  { kind: 'mug', color: 'navy', category: 'tableware', price: 1980, rating: { value: 4.7, count: 64 }, badge: 'new' },
  { kind: 'cap', color: 'beige', category: 'goods', price: 4400, soldOut: true },
  { kind: 'tote', color: 'navy', category: 'goods', price: 3300, rating: { value: 4.0, count: 23 } },
  { kind: 'socks', color: 'navy', category: 'goods', price: 1320, rating: { value: 4.4, count: 188 } },
];

const PAGE_SIZE = 8;
const SWATCHES: Record<Color, string> = { white: '#fbfbf9', navy: '#1f2a44', beige: '#d9c7a3' };

const FACET_IDS = ['category', 'color', 'price'] as const;
type FacetId = (typeof FACET_IDS)[number];

/** 絞り込みの束ごとの、商品の値。 */
const FACET_VALUE: Record<FacetId, (item: Item) => string> = {
  category: (item) => item.category,
  color: (item) => item.color,
  price: (item) => (item.price < 3000 ? 'low' : item.price < 6000 ? 'middle' : 'high'),
};

/** 絞り込みに当てはまるか。skip の束は見ない（その束の選択肢の数を数えるとき）。 */
const matches = (item: Item, facets: ProductListQuery['facets'], skip?: FacetId): boolean =>
  FACET_IDS.every((id) => {
    const chosen = facets[id] ?? [];
    return id === skip || chosen.length === 0 || chosen.includes(FACET_VALUE[id](item));
  });

/** 並び順。おすすめ順は ITEMS の並びのまま。 */
const SORTERS: Record<string, (a: Item, b: Item) => number> = {
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  rating: (a, b) => (b.rating?.value ?? 0) - (a.rating?.value ?? 0),
};

const toProduct = (item: Item, s: Samples): ShopProduct => ({
  id: `${item.kind}-${item.color}`,
  name: fmt(s.nameWithColor, s.products[item.kind], s.colors[item.color]),
  href: preview('shop-product'),
  image: { src: `media/product-${item.kind}-${item.color}.svg`, alt: '' },
  price: item.price,
  compareAt: item.compareAt,
  meta: s.brand,
  rating: item.rating,
  badges: item.badge ? [{ label: s.badges[item.badge], tone: item.badge === 'sale' ? 'error' : 'accent' }] : undefined,
  soldOut: item.soldOut,
});

/**
 * 商品の一覧（P-47）。サーバーの代わりに、条件（絞り込み・並び順・ページ）が変わるたびに少し待ってから、
 * 1 ページ分を返す（待つ間は前の結果のまま）。選択肢の数は、ほかの束の絞り込みに当てはまったものの中で数える。
 */
function ShopListSample(): ReactNode {
  const s = useT().shop.samples;
  const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: 'recommended', page: 1 });
  // 表に出している結果の条件。条件が変わってから届くまでが読み込み中
  const [shown, setShown] = useState(query);
  useEffect(() => {
    const timer = setTimeout(() => setShown(query), 300);
    return () => clearTimeout(timer);
  }, [query]);
  const matched = ITEMS.filter((item) => matches(item, shown.facets));
  const sorter = SORTERS[shown.sort];
  const sorted = sorter ? [...matched].sort(sorter) : matched;
  const facet = (id: FacetId, labels: Readonly<Record<string, string>>): SearchFacet => ({
    id,
    label: s.facets[id],
    options: Object.entries(labels).map(([value, label]) => ({
      value,
      label,
      count: ITEMS.filter((item) => matches(item, shown.facets, id) && FACET_VALUE[id](item) === value).length,
    })),
  });
  return (
    <SiteLayout>
      <ProductListPage
        title={s.allProducts}
        description={s.listDescription}
        breadcrumbs={[{ label: s.home, href: preview('pricing') }, { label: s.allProducts }]}
        products={sorted.slice((shown.page - 1) * PAGE_SIZE, shown.page * PAGE_SIZE).map((item) => toProduct(item, s))}
        total={matched.length}
        pageCount={Math.max(1, Math.ceil(matched.length / PAGE_SIZE))}
        facets={[facet('category', s.categories), facet('color', s.colors), facet('price', s.prices)]}
        sortOptions={[
          { value: 'recommended', label: s.sorts.recommended },
          { value: 'price-asc', label: s.sorts.priceAsc },
          { value: 'price-desc', label: s.sorts.priceDesc },
          { value: 'rating', label: s.sorts.rating },
        ]}
        query={query}
        onQueryChange={setQuery}
        loading={shown !== query}
        priceNote={s.taxIncluded}
      />
    </SiteLayout>
  );
}

/**
 * 商品の詳細（P-48）。色を選ぶと写真が替わる。ネイビーには L が無く、ネイビーの M は残りわずか。
 * 4 点以上をカートに入れようとすると、失敗の文を返す。
 */
function ShopProductSample(): ReactNode {
  const s = useT().shop.samples;
  const d = s.detail;
  const [chosen, setChosen] = useState<ProductOptionValues>({ color: 'white' });
  const color = chosen.color === 'navy' ? 'navy' : 'white';
  const image = (suffix: string, alt: string): { src: string; alt: string; width: number; height: number } => ({
    src: `media/product-shirt-${color}${suffix}.svg`,
    alt: fmt(alt, s.colors[color]),
    width: 400,
    height: 400,
  });
  const stock: ProductStock = color === 'navy' && chosen.size === 'm' ? 'low' : 'in';
  const name = s.products.shirt;
  return (
    <SiteLayout>
      <ProductDetailPage
        name={name}
        breadcrumbs={[{ label: s.home, href: preview('pricing') }, { label: s.allProducts, href: preview('shop-list') }, { label: name }]}
        images={[image('', d.alts.front), image('-back', d.alts.back), image('-detail', d.alts.collar)]}
        meta={s.brand}
        badges={<Badge tone="accent">{s.badges.new}</Badge>}
        rating={{ value: 4.4, count: 86 }}
        price={8800}
        priceNote={s.taxIncluded}
        options={[
          {
            id: 'color',
            label: d.optionColor,
            options: (['white', 'navy'] as const).map((value) => ({ value, label: s.colors[value], swatch: SWATCHES[value] })),
          },
          {
            id: 'size',
            label: d.optionSize,
            options: [
              { value: 's', label: 'S' },
              { value: 'm', label: 'M' },
              { value: 'l', label: 'L', disabled: color === 'navy' },
            ],
          },
        ]}
        defaultOptions={{ color: 'white' }}
        onOptionsChange={setChosen}
        stock={stock}
        maxQuantity={10}
        onAddToCart={async ({ quantity }) => {
          await wait(700);
          return quantity > 3 ? { error: d.limit } : undefined;
        }}
        description={d.description}
        specs={d.specs}
        reviews={d.reviews.map((review, at) => ({ ...review, id: String(at), rating: at === 1 ? 4 : 5, date: minutesAgo((at * 9 + 2) * 1440) }))}
        related={ITEMS.filter((item) => item.kind !== 'shirt')
          .slice(0, 4)
          .map((item) => toProduct(item, s))}
      >
        {d.note}
      </ProductDetailPage>
    </SiteLayout>
  );
}

/** 商品の一覧と詳細の見本（#/preview/<name>）。名前の一覧は TemplatePreview の PREVIEWS にある。 */
export function ShopPreview({ name }: { name: string }): ReactNode {
  switch (name) {
    case 'shop-list':
      return <ShopListSample />;
    case 'shop-product':
      return <ShopProductSample />;
    default:
      return null;
  }
}
