import type ja from '../../ja/demos/cascaderCategory';

export default {
  label: 'Category',
  help: 'Choose down to the most specific category. Out-of-stock categories can’t be selected.',
  placeholder: 'Choose a category',
  names: {
    appliance: 'Appliances',
    kitchen: 'Kitchen appliances',
    riceCooker: 'Rice cookers',
    microwave: 'Microwaves',
    kettle: 'Electric kettles',
    cleaning: 'Cleaning & laundry',
    vacuum: 'Vacuum cleaners',
    washer: 'Washing machines',
    air: 'Air & climate',
    aircon: 'Air conditioners',
    purifier: 'Purifiers (out of stock)',
    furniture: 'Furniture',
    desk: 'Desks',
    chair: 'Chairs',
    shelf: 'Bookshelves',
    gift: 'Gift cards',
  },
  none: 'No category is selected yet',
  chosen: 'Value to submit: {0}',
  comments: {
    options: 'Put the level below in children. An option without children is a selectable leaf',
    value: 'The value is the sequence of value from the root to the leaf. Pass name, and a hidden input with that name is placed for each level',
  },
} satisfies typeof ja;
