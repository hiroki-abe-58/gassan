import type ja from '../../ja/demos/productGridBasic';

export default {
  label: 'New arrivals',
  brand: 'Atlas Wear',
  names: { tee: 'Cotton T-shirt', tote: 'Canvas tote', cap: 'Twill cap', mug: 'Porcelain mug' },
  badgeNew: 'New',
  badgeSale: 'Sale',
  taxIncluded: 'incl. tax',
  addToCart: 'Add to cart',
  added: 'Added to cart',
  comments: {
    grid: 'ProductGrid is a named list. Each card becomes one item',
    link: 'The link is on the name only. Its hit area stretches over the whole card',
    actions: 'The controls in actions sit above the link’s hit area, so they can be pressed',
  },
} satisfies typeof ja;
