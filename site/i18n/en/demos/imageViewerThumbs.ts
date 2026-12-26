import type ja from '../../ja/demos/imageViewerThumbs';

export default {
  label: 'Images of the Mandelbrot set',
  alts: ['The whole set', 'Seahorse valley', 'A branching tip (portrait image)', 'Elephant valley'],
  captions: [
    'The overall shape. A thin needle extends to the left',
    'Seahorse valley, lined with spirals',
    'A branching tip. A portrait image is fitted to the height',
    'Elephant valley, lined with trunk-like shapes',
  ],
  open: ['View “The whole set” larger', 'View “Seahorse valley” larger', 'View “A branching tip” larger', 'View “Elephant valley” larger'],
  comments: {
    start: 'Remember the position of the pressed thumbnail, then open',
    index: 'index is the image to show. When the person viewing moves to another, it arrives through onIndexChange',
  },
} satisfies typeof ja;
