import type ja from '../../ja/demos/playerChapters';

export default {
  label: 'Sample video with chapters',
  chapters: 'Chapters',
  titles: ['Introduction (0:00)', 'How to use it (0:05)', 'Summary (0:10)'],
  comments: {
    starts: 'Where each chapter starts (seconds)',
    state: 'Receives the position through onTimeUpdate and works out the current chapter',
    seek: 'Moves the video element directly; the sliders and the time in the bar follow from the element’s events',
  },
} satisfies typeof ja;
