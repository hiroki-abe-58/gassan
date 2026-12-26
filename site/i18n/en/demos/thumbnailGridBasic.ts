import type ja from '../../ja/demos/thumbnailGridBasic';

export default {
  label: 'Images of the Mandelbrot set',
  alts: ['The whole set', 'Seahorse valley', 'A branching tip', 'Elephant valley'],
  captions: ['1× magnification', '120× magnification', '2,400× magnification', '60× magnification'],
  remove: 'Delete',
  removeNames: ['Delete “The whole set”', 'Delete “Seahorse valley”', 'Delete “A branching tip”', 'Delete “Elephant valley”'],
  restore: 'Restore the deleted images',
  comments: {
    open: 'The index of the pressed image arrives. Open the viewer at that image',
    actions: 'Actions for each image. Even when the visible text is the same, put which image it is about into the name',
  },
} satisfies typeof ja;
