import type ja from '../../ja/demos/captionEdit';

export default {
  label: 'Sample captions',
  position: 'Playback position',
  seconds: 'seconds',
  file: 'captions.vtt',
  lines: ['Hello. This is an introduction to gassan.', 'Captions are an array of rows, each with times and text.', 'In this list, you can edit the times and the text.'],
  comments: {
    position: 'The example has no video, so a slider moves the playback position. In a real app, pass the currentTime of the video',
    change: 'The array after the change arrives. The component holds no values',
    current: 'The current playback position. The row showing at this time is marked, and “Add caption” makes a row at this position',
    seek: '“Go to” on a row. The start time of the row arrives, so set it as the currentTime of the video',
    file: 'Turns it into WebVTT. Make it a Blob and create a URL, and it can be passed to tracks of VideoPlayer',
  },
} satisfies typeof ja;
