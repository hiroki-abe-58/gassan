import type ja from '../ja/uiPlayer';

export default {
  lead: 'VideoPlayer and AudioPlayer are components that play video and audio. They do not use the browser’s controls; play, seek, volume, playback speed, captions and full screen are drawn with gassan’s buttons and sliders. The look, the names and the keyboard interaction are the same in every browser and language.',
  video: {
    title: 'Video',
    intro: 'List candidates in different formats in `src`, and pass captions to `tracks`. The control bar is always shown below the picture and never covers it.',
    exampleTitle: 'Video with captions',
    exampleDescription: 'Choose “日本語” or “English” from the Captions button. Go full screen, and the control bar goes full screen with the picture.',
  },
  audio: {
    title: 'Audio',
    intro: 'Audio becomes a single-row bar. It suits podcast episodes and playing back recordings. `playbackRates` sets the speeds that can be chosen.',
    exampleTitle: 'Audio in a card',
    exampleDescription: 'The speeds are narrowed down to 4.',
  },
  chapters: {
    title: 'Controlling it from outside',
    intro: 'The component does not hold the playback state; it reads it from the `video` or `audio` element. So even when you move the element directly through `mediaRef`, the sliders and the time in the bar follow. A chapter list, resuming where you left off, and syncing with a transcript can be built with `mediaRef` and `onTimeUpdate`.',
    exampleTitle: 'Choose a chapter',
    exampleDescription: 'Press a chapter button, and playback moves to that position. As playback goes on, the button for the current chapter changes.',
  },
  keys: {
    title: 'Keyboard interaction',
    intro: 'The keys work only while focus is inside the player. Typing elsewhere on the page does not affect playback.',
    tableCaption: 'Player keyboard interaction',
    head: { key: 'Key', action: 'Action' },
    rows: [
      { key: 'k / Space', action: 'Play and pause. Space on a button presses that button' },
      { key: '← / →', action: 'Goes back / forward 5 seconds' },
      { key: '↑ / ↓', action: 'Raises / lowers the volume. On the Seek slider, moves the position' },
      { key: 'm', action: 'Mute and unmute' },
      { key: 'f', action: 'Enters and exits full screen (video only)' },
      { key: 'Home / End', action: 'On the Seek slider, goes to the start / end' },
      { key: 'Tab', action: 'Moves through the controls in the bar, in the order they appear' },
    ],
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'The control bar is always shown below the picture. A bar that sits over the picture and disappears after a while cannot be found without hovering, covers the captions, and disappears too soon for some people.',
      'There is no autoplay and no loop. Playback always starts from something the user does.',
      'The Seek slider announces the position and the length in words (“1 minute 23 seconds of 4 minutes 56 seconds”). The visible time display is hidden from screen readers.',
      '“No sound” is shown as a single state. Whether muted or at volume 0, the Mute button is in its pressed state and the Volume slider points to 0.',
      'Only the one caption track being shown is loaded. With one track, the Captions button turns it on and off; with two or more, it opens a menu for choosing “Off” or a language.',
      'Full screen puts the whole player in full screen, so the control bar and the menus work as they are. Where element full screen is not available, as on iPhone, it is left to the OS’s full-screen video.',
      'While waiting for more to load, a “Working” indicator is shown; when the media could not be loaded, a message is shown. Both are announced.',
      'Even in right-to-left languages, the control bar is not mirrored. The playback controls and the position follow the direction of time, not the direction of the text.',
      'In a narrow container and on touch devices, the Volume slider is not shown. The Mute button stays, and the volume can be changed with the device’s buttons.',
    ],
  },
  codeCaption: 'Usage',
  code: "import { AudioPlayer, VideoPlayer } from '@genelab/gassan';\n\n<VideoPlayer\n  label=\"Product introduction\"\n  poster=\"/media/intro.jpg\"\n  src={[\n    { src: '/media/intro.webm', type: 'video/webm' },\n    { src: '/media/intro.mp4', type: 'video/mp4' },\n  ]}\n  tracks={[\n    { src: '/media/intro.ja.vtt', srcLang: 'ja', label: '日本語', default: true },\n    { src: '/media/intro.en.vtt', srcLang: 'en', label: 'English' },\n  ]}\n/>\n\n<AudioPlayer label=\"Episode 12\" src=\"/media/episode-12.mp3\" />",
  a11yCaption: 'How the players behave',
} satisfies typeof ja;
