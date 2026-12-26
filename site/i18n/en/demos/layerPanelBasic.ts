import type ja from '../../ja/demos/layerPanelBasic';

export default {
  label: 'Layers',
  flatAlt: 'The image with the layers stacked',
  names: {
    waves: 'Wave pattern',
    swirl: 'Swirl pattern',
    base: 'Background',
  },
  comments: {
    layers: 'The first item is the front-most layer. A type with your own values added (here, the image to stack, source) is fine too',
    flatten: 'Stacks the visible layers in order from the back into a single image',
    change: 'Receives the array after the change (the second argument tells what changed)',
  },
} satisfies typeof ja;
