import type ja from '../../ja/demos/priceAndRating';

export default {
  plain: 'A plain price',
  sale: 'With a discount',
  monthly: 'Another currency, and a note after the amount',
  rating: 'A rating and the number of ratings',
  small: 'Small stars (for cards in a list)',
  taxIncluded: 'incl. tax',
  perMonth: '/ month',
  comments: {
    compare: 'compareAt is the amount before the discount. It appears only when it is larger than amount',
    locale: 'The digit grouping and the currency symbol follow from the language of the labels and currency',
    stars: 'The stars and the number are a single image. It is read as “4.2 out of 5 (128 ratings)”',
  },
} satisfies typeof ja;
