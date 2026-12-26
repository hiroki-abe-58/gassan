import type ja from '../../ja/demos/maskPainterBasic';

export default {
  label: 'Area to redraw',
  alt: 'The image to paint the mask on. A pattern of circles and lines',
  render: 'Export mask',
  resultAlt: 'The exported mask. The painted part is white and the rest is black',
  comments: {
    value: 'Strokes are held as fractions (0 to 1) of the image. The size is a fraction of the width of the image, too',
    render: 'Exports at the pixel size of the image (the painted part is white and the rest is black)',
  },
} satisfies typeof ja;
