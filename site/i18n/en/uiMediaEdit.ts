import type ja from '../ja/uiMediaEdit';

export default {
  lead: 'Components for screens that edit audio and video: a waveform, and range selection. The components do not play any sound; they only take the array of peaks and the times, draw them, and report the position and the range that were moved. Playing, cutting out and saving are up to your app.',
  waveform: {
    title: 'Waveform',
    intro: '`Waveform` draws the peaks of the audio (`peaks`) as bars, and lays the playback position and the range over them. Pass `onSeek`, and the whole waveform becomes a slider for the playback position; pass any of `selection`, `defaultSelection` or `onSelectionChange`, and the two range thumbs appear.',
    exampleTitle: 'Select a range and play it',
    exampleDescription: 'Press the waveform, and the playback position moves there. Change the range with the thumbs at either end, and “Play selection” plays only what is between them.',
    notes: [
      'Your app passes the playback position (`currentTime`). The `timeupdate` event of an `audio` element fires only a few times a second, so to move the line smoothly, read the position with `requestAnimationFrame` only while the audio is playing.',
      'Pass only `currentTime` without `onSeek`, and it just shows the position (it cannot be moved). When neither the position nor the range can be moved, the whole thing is a single picture (`role="img"`).',
      'The time below the waveform (“0:03.0 – 0:09.0”) is only for the eye. To a screen reader, each thumb says its own time (“Selection start, 3 seconds”).',
      'The start thumb does not go past the end, and the end thumb does not go before the start. When the two sit at the same position, you grab the end thumb in the first half and the start thumb in the second half (so even at either edge, you grab the one that can still move).',
      'The step (`step`) is 0.1 seconds by default. Pass an integer, and the decimals disappear from the time text. To match the frames of a video, pass the length of one frame in seconds (`1 / 30` at 30 frames per second).',
      'The number of peaks does not need to match the displayed width (the grid is stretched to the width of the drawing area). Around 200 to 1000 is a good guide.',
      'The height is `--g-waveform-block-size` (6rem by default). The direction of time does not follow the direction of the text, so even in right-to-left languages, the start is on the left.',
    ],
  },
  peaks: {
    title: 'Making the peaks',
    intro: '`readAudioPeaks` takes an audio file (`Blob`) or its contents (`ArrayBuffer`) and returns the array of peaks and the length. It divides the whole into `count` segments (512 by default) and, for each segment, takes the largest amplitude across all channels.',
    notes: [
      'The browser decodes the audio (Web Audio). The decoded sound is held in memory whole, uncompressed (about 1.3 GB for one hour of 44.1 kHz stereo). For long audio, make the peaks on the server and pass only the array of numbers.',
      'The levels are not normalized. A quiet recording comes out with its low peaks as they are. To fill the drawing area, divide everything by the largest peak before passing it.',
      'For a format the browser cannot decode, or a broken file, it rejects. What to show while waiting and when it fails is up to your app.',
    ],
  },
  keys: {
    title: 'Keyboard',
    intro: 'The Seek slider and the two range thumbs are all browser sliders. Tab moves in the order “Seek → Selection start → Selection end”.',
    tableCaption: 'Waveform keyboard interaction',
    head: { key: 'Key', action: 'Action' },
    rows: [
      { key: '← / →', action: 'Goes back / forward by one step (↓ / ↑ do the same)' },
      { key: 'Page Down / Page Up', action: 'Goes back / forward by a larger amount (the browser decides how much)' },
      { key: 'Home / End', action: 'Goes to the start / end (a range thumb does not go past the other thumb)' },
    ],
  },
  choose: {
    title: 'Which to use',
    tableCaption: 'Choosing between the components that deal with time and ranges',
    head: { part: 'Component', when: 'When to use' },
    rows: [
      { part: 'Waveform', when: 'Where a position is found or a range is cut out while looking at the shape of the sound (audio editing, checking a transcript, clipping)' },
      { part: 'AudioPlayer', when: 'Where audio is only listened to (a full set, from play to volume and speed)' },
      { part: 'RangeSlider', when: 'Where a range of numbers is chosen and the shape of the sound is not needed (price, age)' },
    ],
  },
  codeCaption: 'Usage',
  code: `import { Waveform, readAudioPeaks } from '@genelab/gassan';

const { peaks, duration } = await readAudioPeaks(file); // file is the chosen audio file

<Waveform
  label="Interview audio"
  peaks={peaks}
  duration={duration}
  currentTime={time}
  onSeek={(next) => { audio.currentTime = next; setTime(next); }}
  selection={selection} // [start, end] (seconds)
  onSelectionChange={setSelection}
/>`,
  a11yCaption: 'How the waveform behaves',
} satisfies typeof ja;
