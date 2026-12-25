import type ja from '../ja/uiMediaEdit';

export default {
  lead: 'Components for screens that edit audio and video: a waveform with range selection, a multi-track timeline, and a mixer with a level meter. The components play neither sound nor video; they only take the times, the arrangement and the values, draw them, and report the result of what was moved. Playing, cutting out and saving are up to your app.',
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
  timeline: {
    title: 'Timeline',
    intro: '`MediaTimeline` is an editing surface that lays clips out on multiple tracks. It covers dragging a clip to move it, moving it to another track, dragging either end to change its length, splitting at the playback position, zooming in and out, and moving the playback position. The component does not rewrite `tracks`. It reports the result of a move through `onClipChange` and the position of a split through `onClipSplit`, and your app places the clips again.',
    exampleTitle: 'Move clips and cut them',
    exampleDescription: 'Drag a clip, and a dashed outline shows where it will land. Select it, and handles appear at both ends to change its length. Press the ruler, and the playback position moves there; “Split at playhead” then splits the selected clip in two at that point.',
    notes: [
      'What you pass decides what it can do. `onSelect` turns the clips into buttons, `onClipChange` makes them movable, `onClipSplit` shows the split button, and `onSeek` turns the ruler into a slider for the playback position. Pass none of them, and it is display only.',
      'Clips on the same track do not overlap. If the place a clip is dragged to is taken, it snaps to the nearest gap. A clip does not move to a track that has no gap it fits in.',
      'Do not rely on dragging alone. Clips can also be moved with the keyboard, but aiming at a precise value that way takes effort, so add fields in your app that change the start and length of the selected clip as numbers (as in the example above). Passing `onClipChange` without `onSelect` logs a warning in development.',
      'While an end handle is being dragged, only the appearance changes; it reports once, on release (`kind` is `start` or `end`). It stops at the neighboring clips and at the ends of the whole timeline, and a clip never gets shorter than one step.',
      'Tracks and clips marked `locked` can be selected, but not moved or split. Other clips cannot enter a locked track either.',
      'On touch, long-press a clip (0.3 seconds) and then drag. Moving your finger right away scrolls the viewport sideways. Press Esc in the middle of a drag to cancel it.',
      'The zoom level (`zoom`) is in px per second. The default is 40, and each press of a button doubles or halves it (`minZoom` defaults to 5, `maxZoom` to 320). Zooming keeps the time at the center of the viewport in place. The viewport never moves on its own to follow the playback position.',
      'The step (`step`) is 0.1 seconds by default. Moving, changing the length and the playback position all snap to this step. The track height is `--g-media-timeline-track-size` (3rem by default). To change the color of a clip, pass a CSS color to `color`.',
      'The direction of time does not follow the direction of the text, so even in right-to-left languages, the start is on the left.',
    ],
  },
  mixer: {
    title: 'Mixer',
    intro: '`Mixer` lays channels out side by side and gives each one a volume (a vertical fader), a left-right position (pan), mute, solo and a meter. The component plays no sound and holds no values. It reports the array after a change through `onChannelsChange`, and your app updates `channels` and applies it to the sound.',
    exampleTitle: 'Mix three sounds',
    exampleDescription: 'Press “Play sound”, and three sounds play through Web Audio and the meters move. The faders set the volume, the pan sets left and right, and mute and solo decide which channels sound. “Master” is the volume after everything is combined.',
    notes: [
      'Only the controls you pass values for appear. A channel that is passed `pan` gets the pan thumb, one that is passed `muted` or `solo` gets that button, and one that is passed `level` gets a meter. While a button is not pressed, pass `false` to `muted` and `solo` (leave it out, and the button does not appear). A channel with only a volume, such as the master volume, is also possible.',
      'The volume is 0 to 1 (the same direction as `HTMLMediaElement.volume` and `GainNode.gain`), and the pan is -1 (left) to 1 (right) (the same as `StereoPannerNode.pan`). Values outside the range are clamped to it when drawn.',
      '`mixerGain(channel, channels)` returns the volume with mute and solo taken into account. It is 0 when muted. When any channel is soloed, the channels that are not soloed are 0. Solo is not limited to one channel. A channel that is not passed `solo` is not silenced by another solo.',
      'A channel that is not sounding (muted, or silenced by another solo) gets a dimmed fader.',
      'The meter takes the current amplitude (0 to 1) and draws it on a dB scale (-60 to 0). Pass two, and it draws two bars, left and right. 1 or more is clipping: the bar changes color, and a screen reader says “Clipping”. The component does not measure the sound, so your app passes the amplitude (from a Web Audio `AnalyserNode`, for example).',
      'To use the meter alone, there is `LevelMeter` (the input of a recording, the loudness of synthesized speech). It is horizontal by default, and `orientation="vertical"` makes it vertical.',
      'The fader is `Modal.Slider` with `orientation="vertical"`. It also works outside the mixer as a vertical slider (the minimum is at the bottom).',
      'When the channels do not fit in the container, it scrolls sideways. A channel is 5.5rem wide. A name that does not fit is cut off with an ellipsis (a screen reader reads the whole name).',
      'Pan keeps left on the left, regardless of the direction of the text.',
    ],
  },
  keys: {
    timelineIntro: 'In the timeline, Tab moves in the order “toolbar → Seek → clips” (inside the toolbar, ← → move between the controls). Clips come from the top track down, in order of time. The handles at both ends follow right after the selected clip.',
    mixerIntro: 'In the mixer, Tab moves through each channel in the order “Pan → Volume → Mute → Solo”. A thumb goes up by one step with → and ↑, and down with ← and ↓ (Page Up / Page Down for a larger amount, Home / End to go to either end). Enter or Space toggles a button.',
    timelineCaption: 'Timeline keyboard interaction',
    timelineRows: [
      { key: 'Enter / Space', action: 'Selects the clip / deselects it' },
      { key: 'Alt + ← / →', action: 'Moves the clip by one step (when it hits a neighbor, it jumps over it)' },
      { key: 'Alt + ↑ / ↓', action: 'Moves the clip to the nearest gap on the track above / below' },
      { key: '← / →', action: 'Moves the end handles and the playback position by one step (same as the waveform)' },
      { key: 'Esc', action: 'Cancels a drag in progress' },
    ],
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
      { part: 'MediaTimeline', when: 'Where material is laid out on multiple tracks and its order and lengths are put together (video editing, overdubbing audio, timing subtitles)' },
      { part: 'Mixer', when: 'Where the volume and the left-right position of several sounds are set (adjusting the sound of a video, music production, streaming audio)' },
      { part: 'LevelMeter', when: 'Where the current loudness is shown (the input of a recording, checking a microphone)' },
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
  timelineCodeCaption: 'Timeline usage',
  timelineCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="Intro video"
  tracks={tracks} // [{ id, title, clips: [{ id, title, start, duration }] }] (seconds)
  duration={30}
  currentTime={time}
  onSeek={setTime}
  selectedId={selectedId}
  onSelect={setSelectedId}
  // The component does not rewrite tracks. Your app receives the report and places the clips again
  onClipChange={({ clip, trackId, start, duration }) => moveClip(clip.id, trackId, start, duration)}
  onClipSplit={({ clip, trackId, at }) => splitClip(clip.id, trackId, at)}
/>`,
  mixerCodeCaption: 'Mixer usage',
  mixerCode: `import { Mixer, mixerGain } from '@genelab/gassan';

<Mixer
  label="Mixer"
  channels={channels} // [{ id, title, volume, pan, muted, solo, level }]
  onChannelsChange={setChannels} // The array after the change arrives
/>

// Apply it to the sound (a Web Audio example)
for (const channel of channels) {
  nodes[channel.id].gain.gain.value = mixerGain(channel, channels); // The volume with mute and solo taken into account
  nodes[channel.id].pan.pan.value = channel.pan ?? 0;
}`,
  a11yCaption: 'How the waveform, the timeline and the mixer behave',
} satisfies typeof ja;
