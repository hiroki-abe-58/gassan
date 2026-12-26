import type ja from '../../ja/demos/waveformTrim';

export default {
  label: 'Episode 12 audio',
  play: 'Play selection',
  stop: 'Stop',
  comments: {
    read: 'Reads the audio and turns it into 240 peaks. The peaks can also be made on the server and passed in',
    scale: 'Divides by the highest peak so the waveform fills the drawing area (this recording is quiet)',
    follow: 'While it is playing, reads the position on every frame (timeupdate fires only a few times a second, so the line would jump). Stops at the end of the range',
    peaks: 'Until the audio has been read, passes an empty array and a length of 0. Only a flat line is shown, and no controls',
    seek: 'Receives the time in seconds that the waveform was pressed at, dragged to, or moved to with the arrow keys. Sets the audio position to match',
  },
} satisfies typeof ja;
