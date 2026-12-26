import type ja from '../../ja/demos/imageAdjustBasic';

export default {
  alt: 'The image whose colors are adjusted. A swirling pattern',
  label: 'Color adjustments',
  render: 'Adjust and export',
  resultAlt: 'The image with its colors adjusted',
  comments: {
    preview: 'Shows the result on the spot, without rebuilding the pixels',
    value: 'For every item, 0 means “no change”',
    render: 'Pass the same values, and the image is exported just as you see it',
  },
} satisfies typeof ja;
