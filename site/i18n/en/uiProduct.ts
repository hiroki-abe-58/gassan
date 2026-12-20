import type ja from '../ja/uiProduct';

export default {
  lead: 'Price, RatingStars, ProductCard, ProductGrid and RadioCards are components for screens that sell things. Use them on screens that show prices and options, such as product lists, product pages, and fields for choosing a plan or a shipping method.',
  price: {
    title: 'Price and rating',
    intro:
      '`Price` shows an amount, and `RatingStars` shows an average rating. Both only display something and cannot be pressed. For a field where people enter a rating, use `Modal.Rating`.',
    exampleTitle: 'Prices and stars',
    exampleDescription: 'The amount before a discount is added with a strikethrough. Screen readers tell the two apart as “Current price” and “Regular price”.',
  },
  card: {
    title: 'Product cards and grid',
    intro:
      '`ProductCard` brings an image, badges, a name, a rating and a price together in one card. Put the cards in a `ProductGrid`, and they line up in 2 to 4 columns to fit the width of the container. Pass a `Badge` for the badges, `RatingStars` for the rating and `Price` for the price.',
    exampleTitle: 'A grid of products',
    exampleDescription: 'Press anywhere on a card, and it goes to the product page. “Add to cart” on the last card can be pressed as an action inside the card.',
  },
  tiles: {
    title: 'Card-style options',
    intro:
      '`RadioCards` lays out options, of which only one can be chosen, as cards. The card style suits options that show a note or a price besides the name, such as shipping methods and plans; `variant="chip"` suits short words such as colors and sizes. Name the group with `Modal.Fieldset`.',
    exampleTitle: 'Shipping method, color and size',
    exampleDescription: 'Press anywhere on a card to choose it. With the keyboard, Tab enters the group and the arrow keys move between the options.',
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'How an amount is written follows from the language of the labels and the currency. You do not have to assemble the digit grouping, the currency symbol or the decimal places yourself.',
      'A discount is shown by weight and a strikethrough, not by color. A strikethrough is not read aloud, so visually hidden text says which amount is the current price.',
      'The stars are read as a single image. One sentence gives the scale, the rating and the number of ratings, as in “4.2 out of 5 (128 ratings)”.',
      'The fill of the stars is a width in proportion to the rating. For 4.2, 84% of the 5 stars is filled; it is not rounded to halves or quarters.',
      'The link of a product card is on the name only. Its hit area is stretched over the whole card, so pressing the image or the price follows the link too. There is one Tab stop per card.',
      'Images load as they come near the viewport. The ratio (`ratio`) reserves the space first, so the grid does not shift as they load.',
      'Underneath, an option card is the browser’s radio button. Moving with the arrow keys, submitting in a form and checking that a choice is required are all done by the browser as they are.',
      'The chosen card is shown by a thicker border and a check mark. The space for the mark is reserved from the start, so the text inside does not move when the card is chosen.',
      'A color swatch is decoration and is not read aloud. Always write the name of the color in `label`.',
      'To navigate with a router’s link (such as `Link` in Next.js), pass how to render it through `renderLink` of `ProductCard`.',
    ],
  },
  codeCaption: 'Usage',
  code: "import { Badge, Modal, Price, ProductCard, ProductGrid, RadioCards, RatingStars } from '@genelab/gassan';\n\n<ProductGrid aria-label=\"New arrivals\">\n  {products.map((product) => (\n    <ProductCard\n      key={product.id}\n      name={product.name}\n      href={`/products/${product.id}`}\n      image={{ src: product.image, alt: '' }}\n      badges={product.isNew ? <Badge tone=\"accent\">New</Badge> : undefined}\n      rating={<RatingStars value={product.rating} count={product.reviews} size=\"sm\" />}\n      price={<Price amount={product.price} compareAt={product.listPrice} note=\"incl. tax\" size=\"sm\" />}\n    />\n  ))}\n</ProductGrid>\n\n<Modal.Fieldset label=\"Shipping method\" required>\n  <RadioCards\n    name=\"shipping\"\n    value={shipping}\n    onValueChange={setShipping}\n    options={[\n      { value: 'standard', label: 'Standard shipping', description: 'Arrives in 3–5 days', end: '¥500' },\n      { value: 'express', label: 'Express shipping', description: 'Arrives tomorrow morning', end: '¥900' },\n    ]}\n  />\n</Modal.Fieldset>",
  a11yCaption: 'How the product components behave',
} satisfies typeof ja;
