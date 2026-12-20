export default {
  lead: '商品の一覧と、商品の詳細。ものを売るサイトの「探す」と「選ぶ」の 2 枚を、中身だけのページとして用意した。商品のデータ、絞り込みと並べ替えの計算、カートは利用側に残し、ページは見せ方と操作を受け持つ。外枠（ヘッダとフッタ）は、利用側が包む。',
  list: {
    title: '商品の一覧',
    intro:
      '絞り込み・件数・並び順・商品の並び・ページ送りを積んだページ。いまの条件は `query`（絞り込み・並び順・ページ）で渡し、変わると `onQueryChange` で届く。受け取った条件で商品を取り直し、`products`（いまのページの分）と `total`（当てはまった数）を渡し直す。絞り込みは、器が広ければ左の列に、狭ければ「絞り込み」のボタンから開く面に出る。条件を変えると 1 ページ目に戻る。取り直している間は `loading` を渡す。',
    code: `import { useState } from 'react';
import { ProductListPage, type ProductListQuery } from '@genelab/gassan';

import { useProducts } from './api'; // 条件に合う商品を取ってくる

const SORTS = [
  { value: 'recommended', label: 'おすすめ順' },
  { value: 'price-asc', label: '価格の安い順' },
  { value: 'rating', label: '評価の高い順' },
];

export function Shirts() {
  const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: 'recommended', page: 1 });
  const { products, total, pageCount, facets, loading } = useProducts('shirts', query);

  return (
    <ProductListPage
      title="シャツ"
      breadcrumbs={[{ label: 'ホーム', href: '/' }, { label: 'シャツ' }]}
      products={products}
      total={total}
      pageCount={pageCount}
      facets={facets}
      sortOptions={SORTS}
      query={query}
      onQueryChange={setQuery}
      loading={loading}
      priceNote="税込"
    />
  );
}`,
  },
  detail: {
    title: '商品の詳細',
    intro:
      '写真・名前・評価・価格・選ぶもの・数量・「カートに入れる」と、その下の説明・仕様・レビュー・関連する商品を積んだページ。写真は、押すと大きく見られる。色やサイズ（`options`）は、どれも選んでからでないとカートに入れられず、選ばずに押すと、選んでいない束にエラーを出す。`onAddToCart` には、選んだものと数量が届く。失敗の文（`{ error }`）を返すと、ボタンの下に出す。成功すると「カートに入れました」と知らせ、ページは移らない。説明・仕様・レビュー・関連する商品は、渡したものだけが出る。',
    code: `import { ProductDetailPage } from '@genelab/gassan';

import { addToCart } from './api';

export function Product({ product }) {
  return (
    <ProductDetailPage
      name={product.name}
      breadcrumbs={[{ label: 'ホーム', href: '/' }, { label: 'シャツ', href: '/shirts' }, { label: product.name }]}
      images={product.images}
      rating={{ value: product.rating, count: product.reviewCount }}
      price={product.price}
      compareAt={product.listPrice}
      priceNote="税込"
      options={[
        { id: 'color', label: '色', options: product.colors },
        { id: 'size', label: 'サイズ', options: product.sizes },
      ]}
      stock={product.stock}
      onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
      cartHref="/cart"
      description={product.description}
      specs={product.specs}
      reviews={product.reviews}
      reviewsHref={\`/products/\${product.id}/reviews\`}
      related={product.related}
    />
  );
}`,
  },
  variants: {
    title: '選んだものに合わせる',
    intro:
      '色によって写真が違う、サイズによって在庫が違う、という商品では、`onOptionsChange` で選んだものを受け取り、`images`・`price`・`stock` と、選択肢の `disabled` を渡し直す。写真の組が替わると、1 枚目から見せ直す。在庫が無い（`stock="out"`）間は、ボタンは押せないまま残り、理由として在庫の状態が読まれる。',
    code: `const [chosen, setChosen] = useState({});
const variant = findVariant(product, chosen); // 選んだ色とサイズの組

<ProductDetailPage
  name={product.name}
  images={imagesOf(product, chosen.color)}
  price={variant?.price ?? product.price}
  stock={variant?.stock}
  options={[
    { id: 'color', label: '色', options: product.colors },
    // 選んだ色に無いサイズは、選べなくする
    { id: 'size', label: 'サイズ', options: product.sizes.map((size) => ({ ...size, disabled: !hasVariant(product, chosen.color, size.value) })) },
  ]}
  onOptionsChange={setChosen}
  onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
/>`,
  },
  samples: {
    home: 'ホーム',
    allProducts: 'すべての商品',
    listDescription: '毎日使える、定番の服と小物。',
    brand: 'Atlas Wear',
    taxIncluded: '税込',
    nameWithColor: '{0}（{1}）',
    facets: { category: 'カテゴリ', color: '色', price: '価格' },
    categories: { tops: 'トップス', goods: '小物', tableware: '食器' },
    colors: { white: 'ホワイト', navy: 'ネイビー', beige: 'ベージュ' },
    prices: { low: '3,000 円未満', middle: '3,000〜6,000 円', high: '6,000 円以上' },
    sorts: { recommended: 'おすすめ順', priceAsc: '価格の安い順', priceDesc: '価格の高い順', rating: '評価の高い順' },
    badges: { new: '新着', sale: 'セール' },
    products: {
      shirt: 'リネンのシャツ',
      tee: 'コットンの T シャツ',
      cap: 'ツイルのキャップ',
      tote: 'キャンバスのトート',
      mug: '磁器のマグカップ',
      socks: 'リブのソックス',
    },
    detail: {
      optionColor: '色',
      optionSize: 'サイズ',
      alts: { front: '{0}のシャツの正面', back: '{0}のシャツの背中', collar: '{0}のシャツの襟とボタン' },
      description:
        '洗うほどやわらかくなる、フランス産の麻のシャツ。風を通すので、夏は 1 枚で、春と秋は羽織りとして着られます。ゆとりのある形なので、肩まわりが楽に動きます。',
      specs: [
        { term: '素材', details: '麻 100%' },
        { term: '生産国', details: '日本' },
        { term: '洗い方', details: '洗濯機で洗えます（ネットを使用）' },
        { term: '着丈', details: 'S 68 cm・M 71 cm・L 74 cm' },
      ],
      note: '5,000 円以上のご注文は送料無料。届いてから 30 日以内なら、返品できます。',
      limit: '一度に入れられるのは 3 点までです。数量を減らしてください。',
      reviews: [
        { author: 'さとう', title: '夏はこればかり着ています', body: '軽くて、汗をかいても張り付きません。\n洗濯機で洗っても、形がくずれませんでした。' },
        { author: 'たなか', title: '少し大きめ', body: 'ふだんは M ですが、S でちょうどでした。生地はとても良いです。' },
        { author: 'すずき', title: '色がきれい', body: 'ネイビーを買いました。写真のとおりの、深い色です。' },
      ],
    },
  },
  a11yCaption: '商品を見せるページの振る舞い',
};
