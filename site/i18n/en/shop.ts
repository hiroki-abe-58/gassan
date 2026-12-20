import type ja from '../ja/shop';

export default {
  lead: 'A product list and a product detail page. The “find” and “choose” pages of a site that sells things, provided as pages with content only. The product data, the filtering and sorting, and the cart stay with your app; the pages take care of the presentation and the interaction. Your app wraps them in the site frame (the header and footer).',
  list: {
    title: 'Product list',
    intro:
      'A page that stacks the filters, the count, the sort order, the product grid and the pagination. Pass the current conditions as `query` (filters, sort order and page); when they change, they arrive through `onQueryChange`. Fetch the products again with the conditions you receive, and pass `products` (those on the current page) and `total` (the number that matched) again. The filters sit in a column on the left when the container is wide, and in a panel opened from the “Filters” button when it is narrow. Changing the conditions goes back to page 1. Pass `loading` while the products are being fetched again.',
    code: `import { useState } from 'react';
import { ProductListPage, type ProductListQuery } from '@genelab/gassan';

import { useProducts } from './api'; // Fetches the products that match the conditions

const SORTS = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'rating', label: 'Highest rated' },
];

export function Shirts() {
  const [query, setQuery] = useState<ProductListQuery>({ facets: {}, sort: 'recommended', page: 1 });
  const { products, total, pageCount, facets, loading } = useProducts('shirts', query);

  return (
    <ProductListPage
      title="Shirts"
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Shirts' }]}
      products={products}
      total={total}
      pageCount={pageCount}
      facets={facets}
      sortOptions={SORTS}
      query={query}
      onQueryChange={setQuery}
      loading={loading}
      priceNote="incl. tax"
    />
  );
}`,
  },
  detail: {
    title: 'Product detail',
    intro:
      'A page that stacks the photos, the name, the rating, the price, the options, the quantity and “Add to cart”, and below them the “Description”, “Details”, “Reviews” and “Related products” sections. Press a photo to view it larger. Every one of the colors, sizes and so on (`options`) has to be chosen before the product can be added to the cart; pressing the button without choosing shows an error on each group with nothing chosen. `onAddToCart` receives the chosen options and the quantity. Return an error message (`{ error }`), and it is shown below the button. On success, the page announces “Linen shirt was added to your cart” (with the name of the product) and stays where it is. The description, the details, the reviews and the related products appear only when you pass them.',
    code: `import { ProductDetailPage } from '@genelab/gassan';

import { addToCart } from './api';

export function Product({ product }) {
  return (
    <ProductDetailPage
      name={product.name}
      breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Shirts', href: '/shirts' }, { label: product.name }]}
      images={product.images}
      rating={{ value: product.rating, count: product.reviewCount }}
      price={product.price}
      compareAt={product.listPrice}
      priceNote="incl. tax"
      options={[
        { id: 'color', label: 'Color', options: product.colors },
        { id: 'size', label: 'Size', options: product.sizes },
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
    title: 'Adapting to the chosen options',
    intro:
      'For a product whose photos differ by color, or whose stock differs by size, take the chosen options through `onOptionsChange` and pass `images`, `price`, `stock` and the `disabled` of each option again. When the set of photos is swapped, they are shown again from the first one. While the product is out of stock (`stock="out"`), the button stays in place but cannot be pressed, and the stock status is read as the reason.',
    code: `const [chosen, setChosen] = useState({});
const variant = findVariant(product, chosen); // The combination of the chosen color and size

<ProductDetailPage
  name={product.name}
  images={imagesOf(product, chosen.color)}
  price={variant?.price ?? product.price}
  stock={variant?.stock}
  options={[
    { id: 'color', label: 'Color', options: product.colors },
    // Sizes that the chosen color does not come in cannot be chosen
    { id: 'size', label: 'Size', options: product.sizes.map((size) => ({ ...size, disabled: !hasVariant(product, chosen.color, size.value) })) },
  ]}
  onOptionsChange={setChosen}
  onAddToCart={({ options, quantity }) => addToCart(product.id, options, quantity)}
/>`,
  },
  samples: {
    home: 'Home',
    allProducts: 'All products',
    listDescription: 'Staple clothes and accessories for every day.',
    brand: 'Atlas Wear',
    taxIncluded: 'incl. tax',
    nameWithColor: '{0} ({1})',
    facets: { category: 'Category', color: 'Color', price: 'Price' },
    categories: { tops: 'Tops', goods: 'Accessories', tableware: 'Tableware' },
    colors: { white: 'White', navy: 'Navy', beige: 'Beige' },
    prices: { low: 'Under ¥3,000', middle: '¥3,000–¥6,000', high: '¥6,000 and over' },
    sorts: { recommended: 'Recommended', priceAsc: 'Price: low to high', priceDesc: 'Price: high to low', rating: 'Highest rated' },
    badges: { new: 'New', sale: 'Sale' },
    products: {
      shirt: 'Linen shirt',
      tee: 'Cotton T-shirt',
      cap: 'Twill cap',
      tote: 'Canvas tote',
      mug: 'Porcelain mug',
      socks: 'Ribbed socks',
    },
    detail: {
      optionColor: 'Color',
      optionSize: 'Size',
      alts: { front: '{0} shirt, front', back: '{0} shirt, back', collar: '{0} shirt, collar and buttons' },
      description:
        'A shirt in French linen that gets softer with every wash. It lets the air through, so you can wear it on its own in summer and as a light layer in spring and fall. The relaxed cut leaves your shoulders free to move.',
      specs: [
        { term: 'Material', details: '100% linen' },
        { term: 'Made in', details: 'Japan' },
        { term: 'Care', details: 'Machine washable (use a laundry net)' },
        { term: 'Length', details: 'S 68 cm, M 71 cm, L 74 cm' },
      ],
      note: 'Free shipping on orders of ¥5,000 or more. You can return items within 30 days of delivery.',
      limit: 'You can add up to 3 at a time. Reduce the quantity.',
      reviews: [
        { author: 'Emily', title: 'I wear it all summer', body: 'It’s light and doesn’t cling, even when I sweat.\nIt kept its shape after a run through the washing machine.' },
        { author: 'Daniel', title: 'Runs a little large', body: 'I usually wear an M, but the S fit just right. The fabric is very nice.' },
        { author: 'Grace', title: 'Beautiful color', body: 'I bought the navy one. It’s a deep color, just like in the photos.' },
      ],
    },
  },
  a11yCaption: 'How the product list and detail templates behave',
} satisfies typeof ja;
