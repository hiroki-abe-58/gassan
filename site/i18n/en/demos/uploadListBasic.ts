import type ja from '../../ja/demos/uploadListBasic';

export default {
  add: 'Add 3 files',
  names: ['Storefront.jpg', 'Intro video.mp4', 'Quote.pdf'],
  tooLarge: 'Larger than 20 MB',
  comments: {
    progress: 'Your app does the uploading. Pass the progress (0 to 1) and the status in items',
    cancel: '“Cancel” on a file that is waiting or uploading',
    retry: '“Retry” on a file that failed',
  },
} satisfies typeof ja;
