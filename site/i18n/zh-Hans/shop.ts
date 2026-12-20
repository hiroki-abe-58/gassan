import type ja from '../ja/shop';

export default {
  lead: '商品列表，以及商品详情。销售类网站里“找”和“选”的这两个页面，做成了只有内容的页面。商品的数据、筛选与排序的计算、购物车都留给应用自己处理，页面只负责呈现方式和操作。外框（页眉和页脚）由应用自己来包裹。',
  list: {
    title: '商品列表',
    intro:
      '由筛选、商品数量、排序、商品网格和分页叠放而成的页面。当前的条件通过 `query`（筛选、排序、页码）传入，变化时通过 `onQueryChange` 传出。按收到的条件重新获取商品，再重新传入 `products`（当前这一页的商品）和 `total`（符合条件的数量）。筛选在容器较宽时显示在左侧一栏，较窄时显示在从“筛选”按钮打开的面板中。更改条件后会回到第 1 页。重新获取期间传入 `loading`。',
    code: `import { useState } from 'react';
import { ProductListPage, type ProductListQuery } from '@genelab/gassan';

import { useProducts } from './api'; // 获取符合条件的商品

const SORTS = [
  { value: 'recommended', label: '推荐' },
  { value: 'price-asc', label: '价格从低到高' },
  { value: 'rating', label: '评分从高到低' },
];

export function Shirts() {
  const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: 'recommended', page: 1 });
  const { products, total, pageCount, facets, loading } = useProducts('shirts', query);

  return (
    <ProductListPage
      title="衬衫"
      breadcrumbs={[{ label: '首页', href: '/' }, { label: '衬衫' }]}
      products={products}
      total={total}
      pageCount={pageCount}
      facets={facets}
      sortOptions={SORTS}
      query={query}
      onQueryChange={setQuery}
      loading={loading}
      priceNote="含税"
    />
  );
}`,
  },
  detail: {
    title: '商品详情',
    intro:
      '由图片、名称、评分、价格、选项、数量、“加入购物车”，以及下方的商品介绍、规格、评价、相关商品叠放而成的页面。图片按下后可以放大查看。颜色、尺码这些选项（`options`）必须全部选好才能加入购物车；没选就按下时，会在还没选的选项组上显示错误。`onAddToCart` 会收到所选的选项和数量。返回失败的文字（`{ error }`）时，会显示在按钮下方。成功后会提示“已加入购物车”，页面不会跳转。商品介绍、规格、评价和相关商品，只有传入了的才会显示。',
    code: `import { ProductDetailPage } from '@genelab/gassan';

import { addToCart } from './api';

export function Product({ product }) {
  return (
    <ProductDetailPage
      name={product.name}
      breadcrumbs={[{ label: '首页', href: '/' }, { label: '衬衫', href: '/shirts' }, { label: product.name }]}
      images={product.images}
      rating={{ value: product.rating, count: product.reviewCount }}
      price={product.price}
      compareAt={product.listPrice}
      priceNote="含税"
      options={[
        { id: 'color', label: '颜色', options: product.colors },
        { id: 'size', label: '尺码', options: product.sizes },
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
    title: '配合所选的选项',
    intro:
      '对于图片随颜色不同、库存随尺码不同的商品，通过 `onOptionsChange` 接收所选的选项，再重新传入 `images`、`price`、`stock`，以及选项的 `disabled`。图片组更换后，会从第 1 张重新显示。没有库存（`stock="out"`）期间，按钮会保留在原处但不能按下，并读出库存状态作为原因。',
    code: `const [chosen, setChosen] = useState({});
const variant = findVariant(product, chosen); // 所选颜色和尺码对应的组合

<ProductDetailPage
  name={product.name}
  images={imagesOf(product, chosen.color)}
  price={variant?.price ?? product.price}
  stock={variant?.stock}
  options={[
    { id: 'color', label: '颜色', options: product.colors },
    // 所选颜色没有的尺码，设为不可选
    { id: 'size', label: '尺码', options: product.sizes.map((size) => ({ ...size, disabled: !hasVariant(product, chosen.color, size.value) })) },
  ]}
  onOptionsChange={setChosen}
  onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
/>`,
  },
  samples: {
    home: '首页',
    allProducts: '全部商品',
    listDescription: '每天都用得上的经典服装和配饰。',
    brand: 'Atlas Wear',
    taxIncluded: '含税',
    nameWithColor: '{0}（{1}）',
    facets: { category: '分类', color: '颜色', price: '价格' },
    categories: { tops: '上装', goods: '配饰', tableware: '餐具' },
    colors: { white: '白色', navy: '藏青色', beige: '米色' },
    prices: { low: '低于 3,000 日元', middle: '3,000〜6,000 日元', high: '6,000 日元以上' },
    sorts: { recommended: '推荐', priceAsc: '价格从低到高', priceDesc: '价格从高到低', rating: '评分从高到低' },
    badges: { new: '新品', sale: '特价' },
    products: {
      shirt: '亚麻衬衫',
      tee: '棉质 T 恤',
      cap: '斜纹棒球帽',
      tote: '帆布托特包',
      mug: '陶瓷马克杯',
      socks: '罗纹袜',
    },
    detail: {
      optionColor: '颜色',
      optionSize: '尺码',
      alts: { front: '{0}衬衫的正面', back: '{0}衬衫的背面', collar: '{0}衬衫的衣领和纽扣' },
      description:
        '越洗越柔软的法国产亚麻衬衫。透气性好，夏天可以单穿，春秋可以当外搭。版型宽松，肩部活动自如。',
      specs: [
        { term: '材质', details: '100% 亚麻' },
        { term: '产地', details: '日本' },
        { term: '洗涤方式', details: '可机洗（请使用洗衣袋）' },
        { term: '衣长', details: 'S 68 cm、M 71 cm、L 74 cm' },
      ],
      note: '订单满 5,000 日元免运费。收货后 30 天内可以退货。',
      limit: '一次最多只能加入 3 件。请减少数量。',
      reviews: [
        { author: '小周', title: '夏天几乎天天穿', body: '很轻，出汗也不会粘在身上。\n用洗衣机洗过，也没有变形。' },
        { author: '阿杰', title: '稍微偏大', body: '平时穿 M 码，这件 S 码正合适。面料非常好。' },
        { author: '晓雯', title: '颜色很好看', body: '买的是藏青色。颜色很深，和图片上一样。' },
      ],
    },
  },
  a11yCaption: '商品展示页面的行为',
} satisfies typeof ja;
