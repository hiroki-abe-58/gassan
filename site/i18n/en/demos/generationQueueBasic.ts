import type ja from '../../ja/demos/generationQueueBasic';

export default {
  add: 'Request 3 generations',
  names: ['Overall shape', 'Seahorse valley', 'Elephant valley'],
  details: ['4 images', '2 images', '1 image'],
  busy: 'The service is busy. Wait a moment and try again.',
  comments: {
    progress: 'Your app does the generating. Pass the progress (0 to 1) and the status in items',
    cancel: '“Cancel” on a row that is waiting or generating',
    retry: '“Retry” on a row that failed',
  },
} satisfies typeof ja;
