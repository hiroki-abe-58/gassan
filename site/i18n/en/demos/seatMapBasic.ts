import type ja from '../../ja/demos/seatMapBasic';

export default {
  label: 'Seats',
  front: 'Screen',
  standard: 'Standard seat ¥1,900',
  premium: 'Premium seat ¥2,600',
  picked: 'Seats chosen:',
  none: 'Choose your seats (up to 4)',
  comments: {
    rows: 'Row by row, list the seats from the start of the row. null is an aisle',
    zones: 'Zones (prices and so on) show in the seat colors, in the legend and in what is read out. max is the limit on how many can be chosen',
    summary: 'From the chosen seats (an array of ids), build the total amount and the next screen',
  },
} satisfies typeof ja;
