import type ja from '../ja/shop';

export default {
  lead: '商品清單，以及商品詳細資料。這是購物網站的「找商品」與「選商品」兩個頁面，做成了只有內容的頁面。商品資料、篩選與排序的計算、購物車都留給使用端自行處理，頁面只負責呈現方式與操作。外框（頁首與頁尾）由使用端包上。',
  list: {
    title: '商品清單',
    intro:
      '依序疊放篩選、商品數量、排序、商品的排列、分頁的頁面。目前的條件以 `query`（篩選、排序、頁碼）傳入，條件改變時會透過 `onQueryChange` 傳出。以收到的條件重新取得商品，再重新傳入 `products`（目前這一頁的商品）與 `total`（符合條件的數量）。容器較寬時，篩選顯示在左側一欄；容器較窄時，顯示在從「篩選」按鈕開啟的面板中。變更條件後會回到第 1 頁。重新取得期間傳入 `loading`。',
    code: `import { useState } from 'react';
import { ProductListPage, type ProductListQuery } from '@genelab/gassan';

import { useProducts } from './api'; // 取得符合條件的商品

const SORTS = [
  { value: 'recommended', label: '推薦排序' },
  { value: 'price-asc', label: '價格由低到高' },
  { value: 'rating', label: '評分由高到低' },
];

export function Shirts() {
  const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: 'recommended', page: 1 });
  const { products, total, pageCount, facets, loading } = useProducts('shirts', query);

  return (
    <ProductListPage
      title="襯衫"
      breadcrumbs={[{ label: '首頁', href: '/' }, { label: '襯衫' }]}
      products={products}
      total={total}
      pageCount={pageCount}
      facets={facets}
      sortOptions={SORTS}
      query={query}
      onQueryChange={setQuery}
      loading={loading}
      priceNote="含稅"
    />
  );
}`,
  },
  detail: {
    title: '商品詳細資料',
    intro:
      '依序疊放照片、名稱、評分、價格、選項、數量、「加入購物車」，以及下方的商品說明、規格、評價、相關商品的頁面。照片按下後可以放大檢視。顏色與尺寸（`options`）要全部選好才能加入購物車；沒選就按下時，會在還沒選的群組顯示錯誤。`onAddToCart` 會收到所選的選項與數量。回傳失敗的訊息（`{ error }`）時，會顯示在按鈕下方。成功時會以「已將 亞麻襯衫 加入購物車」這樣的文字通知，不會切換頁面。商品說明、規格、評價、相關商品，只會顯示有傳入的部分。',
    code: `import { ProductDetailPage } from '@genelab/gassan';

import { addToCart } from './api';

export function Product({ product }) {
  return (
    <ProductDetailPage
      name={product.name}
      breadcrumbs={[{ label: '首頁', href: '/' }, { label: '襯衫', href: '/shirts' }, { label: product.name }]}
      images={product.images}
      rating={{ value: product.rating, count: product.reviewCount }}
      price={product.price}
      compareAt={product.listPrice}
      priceNote="含稅"
      options={[
        { id: 'color', label: '顏色', options: product.colors },
        { id: 'size', label: '尺寸', options: product.sizes },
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
    title: '配合所選的選項',
    intro:
      '對於照片隨顏色不同、庫存隨尺寸不同的商品，以 `onOptionsChange` 接收所選的選項，再重新傳入 `images`、`price`、`stock`，以及選項的 `disabled`。照片組換掉後，會從第 1 張重新顯示。沒有庫存（`stock="out"`）期間，按鈕會保留但不能按，並朗讀庫存狀態作為原因。',
    code: `const [chosen, setChosen] = useState({});
const variant = findVariant(product, chosen); // 所選顏色與尺寸的組合

<ProductDetailPage
  name={product.name}
  images={imagesOf(product, chosen.color)}
  price={variant?.price ?? product.price}
  stock={variant?.stock}
  options={[
    { id: 'color', label: '顏色', options: product.colors },
    // 所選顏色沒有的尺寸，設為不能選
    { id: 'size', label: '尺寸', options: product.sizes.map((size) => ({ ...size, disabled: !hasVariant(product, chosen.color, size.value) })) },
  ]}
  onOptionsChange={setChosen}
  onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
/>`,
  },
  samples: {
    home: '首頁',
    allProducts: '所有商品',
    listDescription: '每天都能用的經典服飾與配件。',
    brand: 'Atlas Wear',
    taxIncluded: '含稅',
    nameWithColor: '{0}（{1}）',
    facets: { category: '分類', color: '顏色', price: '價格' },
    categories: { tops: '上衣', goods: '配件', tableware: '餐具' },
    colors: { white: '白色', navy: '海軍藍', beige: '米色' },
    prices: { low: '未滿 3,000 日圓', middle: '3,000〜6,000 日圓', high: '6,000 日圓以上' },
    sorts: { recommended: '推薦排序', priceAsc: '價格由低到高', priceDesc: '價格由高到低', rating: '評分由高到低' },
    badges: { new: '新品', sale: '特價' },
    products: {
      shirt: '亞麻襯衫',
      tee: '棉質 T 恤',
      cap: '斜紋棒球帽',
      tote: '帆布托特包',
      mug: '陶瓷馬克杯',
      socks: '羅紋襪',
    },
    detail: {
      optionColor: '顏色',
      optionSize: '尺寸',
      alts: { front: '{0}襯衫的正面', back: '{0}襯衫的背面', collar: '{0}襯衫的衣領與鈕扣' },
      description:
        '越洗越柔軟的法國產亞麻襯衫。透氣性佳，夏天可以單穿，春秋可以當作外搭。版型寬鬆，肩膀一帶活動自如。',
      specs: [
        { term: '材質', details: '亞麻 100%' },
        { term: '產地', details: '日本' },
        { term: '洗滌方式', details: '可用洗衣機清洗（請使用洗衣袋）' },
        { term: '衣長', details: 'S 68 cm、M 71 cm、L 74 cm' },
      ],
      note: '訂單滿 5,000 日圓免運費。收到商品後 30 天內可以退貨。',
      limit: '一次最多只能加入 3 件。請減少數量。',
      reviews: [
        { author: '怡君', title: '夏天幾乎都穿這件', body: '很輕，流汗也不會黏在身上。\n用洗衣機洗過，版型也沒有走樣。' },
        { author: '志明', title: '稍微偏大', body: '平常穿 M，這件穿 S 剛剛好。布料非常好。' },
        { author: '雅婷', title: '顏色很漂亮', body: '買了海軍藍。和照片一樣，是很深的顏色。' },
      ],
    },
  },
  a11yCaption: '商品展示頁面的行為',
} satisfies typeof ja;
