import type ja from '../../ja/demos/imageHistogramBasic';

export default {
  alt: 'The image whose brightness distribution is shown. A wave-like pattern',
  channels: 'Distribution to show',
  luma: 'Luminance',
  rgb: 'Red, green and blue',
  histogram: 'Histogram',
  adjust: 'Brightness and contrast',
  comments: {
    read: 'Counts on the image after the edits have been applied',
    data: 'null until it has been counted (an empty box is shown)',
    controls: 'Limit which sliders are shown',
  },
} satisfies typeof ja;
