import type ja from '../../ja/demos/playerVideo';

export default {
  label: 'Sample video with captions',
  comments: {
    sources: 'Candidates in different formats; the browser picks the first one it can play',
    tracks: 'Captions are WebVTT; with two or more, the button in the bar becomes a menu for choosing a language',
  },
} satisfies typeof ja;
