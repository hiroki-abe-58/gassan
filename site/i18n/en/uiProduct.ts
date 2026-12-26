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
  seats: {
    title: 'Choosing seats',
    intro: '`SeatMap` shows the seats of a cinema, a hall or a vehicle in their layout, for people to choose from.',
    exampleTitle: 'Choose up to 4 seats in a cinema',
    exampleDescription: 'The colors show the price zones. Seats with diagonal lines are taken. Press another seat after choosing 4, and it tells you the limit on how many can be chosen.',
    notes: [
      'Pass the seats row by row (`rows`), each row listed from its start. `null` is an aisle and only takes up space. What shows inside a seat is its number (`label`), and together with the name of the row it is read out as “Row A, seat 3”.',
      'The chosen seats are an array of ids (`value`). The total amount and the list of chosen seats are for your app to build from this array.',
      'Taken seats (`taken`) are kept, not removed, because people judge which seats are free together with how the seats around them are filled. They can be reached with the keyboard too, and are read out as taken.',
      '`max` is the limit on how many can be chosen. Press another seat at the limit, and it is not chosen; a message says so instead. When `max` is 1, the choice moves to the seat that was pressed.',
      'Zones (`zones`) are differences in price or class. They show in the seat colors and in the legend. So that nothing relies on color alone, the zone of the seat under the pointer or with focus is written out below, and it is included in what is read out too.',
      'With the keyboard, the arrow keys move to the next seat (skipping aisles), Home and End move to the ends of the row, Ctrl + Home and Ctrl + End move to the ends of the map, and Space or Enter chooses a seat or removes the choice. Only one seat is a Tab stop.',
      'A wide map scrolls sideways inside its container. Shrinking the seats would make them impossible to press, so they are not shrunk. The size of a seat can be changed with `--g-seat-size` (2rem by default).',
      'Someone else may take a seat while a person is still choosing. Fetching the availability again and passing `taken` again, and, when a chosen seat has been taken, removing it from `value` and telling the person, are the responsibility of your app. If seats are held only for a limited time, combine it with `Countdown`.',
    ],
    code: "import { SeatMap } from '@genelab/gassan';\n\n<SeatMap\n  label=\"Seats\"\n  front=\"Screen\"\n  rows={[\n    { label: 'A', seats: [{ id: 'A-1', label: '1' }, { id: 'A-2', label: '2', taken: true }, null, { id: 'A-3', label: '3' }] },\n  ]}\n  max={4}\n  value={seats}\n  onValueChange={setSeats}\n/>",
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
