import type ja from '../../ja/demos/virtualOrders';

export default {
  label: 'Order history',
  first: 'To the top',
  middle: 'To item 5000',
  last: 'To the end',
  order: 'Order #{0}',
  events: ['Order received', 'Payment confirmed', 'Shipped', 'Delivered'],
  range: 'Showing {1}–{2} of {0}',
  comments: {
    size: 'Decide the height up front (if it differs from item to item, pass a function that returns the height for a position)',
  },
} satisfies typeof ja;
