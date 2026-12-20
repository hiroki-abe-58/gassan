import type ja from '../../ja/demos/radioCardsBasic';

export default {
  shipping: 'Shipping method',
  standard: { label: 'Standard shipping', description: 'Arrives in 3–5 days', price: '¥500' },
  express: { label: 'Express shipping', description: 'Arrives tomorrow morning', price: '¥900' },
  pickup: { label: 'Pick up in store', description: 'Not available in your area', price: 'Free' },
  color: 'Color',
  colors: { white: 'White', navy: 'Navy', beige: 'Beige' },
  size: 'Size',
  comments: {
    card: 'The name of the radio is label only. description and end are read as its description',
    disabled: 'An option that cannot be chosen is disabled',
    chip: 'chip lines up short words in a row. The color swatch is decoration; write the name of the color in label',
    soldOut: 'A size that is out of stock cannot be chosen and gets a strikethrough',
  },
} satisfies typeof ja;
