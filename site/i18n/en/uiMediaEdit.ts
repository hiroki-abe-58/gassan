import type ja from '../ja/uiMediaEdit';

export default {
  lead: 'Components for screens that edit audio and video: a waveform with range selection, a multi-track timeline with markers, a mixer with a level meter, and a caption editor. The components play neither sound nor video; they only take the times, the arrangement and the values, draw them, and report the result of what was moved. Playing, cutting out and saving are up to your app.',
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
      'Give tracks a `group`, and a clip can only move between tracks in the same group (so that a video clip cannot be dropped on an audio track). Both dragging and Alt + ↑ / ↓ skip tracks in other groups. Tracks that leave `group` out are in the same group as each other.',
      'Give a clip a `trimLimit`, and its ends can only be extended that far (`start` is how many more seconds the start edge can go earlier, `end` how many more the end edge can go later). Use it for clips that cannot be longer than their media. The handle stops on the inner side of a step. Shortening is not limited.',
      'Give a clip `peaks` (the peaks of the audio, 0 to 1), and a waveform is drawn below its name. It is decorative, so it is not read out by a screen reader. The peaks are stretched over the current length of the clip. While an end is being dragged, the peaks stay fixed in time (the part that was shortened is hidden, and the part that was extended is left empty); once the drag ends, your app passes the peaks for the new length. `VideoEditorPage` cuts the part a clip uses out of the peaks of its media (the `peaks` of `media`) by itself.',
      'Pass `onClipRemove`, and a “Delete clip” button appears and reports the selected clip to delete (Delete / Backspace on a clip does the same). Once the clip is gone, its name is announced and focus moves to the neighboring clip on the same track. The component has no undo, so provide one in your app.',
      'On touch, long-press a clip (0.3 seconds) and then drag. Moving your finger right away scrolls the viewport sideways. Press Esc in the middle of a drag to cancel it.',
      'The zoom level (`zoom`) is in px per second. The default is 40, and each press of a button doubles or halves it (`minZoom` defaults to 5, `maxZoom` to 320). Zooming keeps the time at the center of the viewport in place. The viewport never moves on its own to follow the playback position.',
      'The step (`step`) is 0.1 seconds by default. Moving, changing the length and the playback position all snap to this step. The track height is `--g-media-timeline-track-size` (3rem by default). To change the color of a clip, pass a CSS color to `color`.',
      'The direction of time does not follow the direction of the text, so even in right-to-left languages, the start is on the left.',
    ],
  },
  markers: {
    title: 'Markers',
    intro: 'Pass `markers` to `MediaTimeline`, and a Markers lane appears below the ruler. Use it to place marks in time, such as the start of a chapter, a spot to fix or the position of a beat. The left edge of a flag is its time, and a line runs down to the bottom of the tracks. The component does not rewrite `markers`. It reports the result of a move through `onMarkerChange` and the position to add at through `onMarkerAdd`, and your app rebuilds the array.',
    exampleTitle: 'Add markers and move them',
    exampleDescription: '“Add marker” adds a marker at the playback position. Drag a flag, and its time changes; press it, and the playback position moves there and fields open to edit its name and time.',
    notes: [
      'What you pass decides what it can do. `onMarkerSelect` turns the markers into buttons, `onMarkerChange` makes them movable, and `onMarkerAdd` shows the “Add marker” button. With `markers` alone, it is display only.',
      'What a press does is up to your app. The component only reports the marker that was pressed (it can be used to move the playback position, to open fields that edit the name, or to delete the marker).',
      'A marker is moved by dragging it or with Alt + ← / →. While it is being dragged, only the flag and the line move; it reports once, on release. It does not go outside the whole timeline. It can jump over other markers, and can also sit at the same time as another one.',
      'Do not rely on dragging alone. Add a field in your app that changes the time of the pressed marker as a number (as in the example above). Passing `onMarkerChange` without `onMarkerSelect` logs a warning in development.',
      '“Add marker” reports the playback position (`currentTime`) in seconds, snapped to the step. While no playback position is passed, it cannot be pressed. Your app assigns the name and the `id`.',
      'A flag is cut off with an ellipsis just before the next marker (flags do not overlap and hide a name). It never gets smaller than the size that can be pressed (24px). For a marker right at the end, the flag goes to the left of the line.',
      'To change the color, pass a CSS color to `color`. Do not tell kinds apart by color alone (put the kind in the name too).',
      'Passing an empty array to `markers` still shows the lane (so that the place where markers will go is visible). To leave the lane out, do not pass `markers`.',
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
  captions: {
    title: 'Caption editor',
    intro: '`CaptionEditor` edits timed caption rows (start, end and text) in a list. Use it to touch up captions that come out of transcription or video generation. The component holds no values. It reports the array after a change through `onCuesChange`, and your app updates `cues`.',
    exampleTitle: 'Edit captions',
    exampleDescription: 'Edit the times and the text, and the WebVTT below changes on the spot. Move the playback position slider, and the row showing at that time is marked.',
    notes: [
      'The time fields show the time in the form “1:23.4”. What is typed is read on blur or on Enter (“83.4” and “0:01:23.4” are also accepted). If it cannot be read, the field goes back to its previous value. ↑ and ↓ move the time by one step (`step`; 0.1 seconds by default).',
      'A row whose end is not after its start shows an error message. A row that overlaps the previous row shows only a notice (overlapping captions are valid in the file formats). In neither case does the component fix the values. Fixing them is up to the person.',
      'Rows are drawn in the order they are passed. They are not sorted by time (so that a row does not move while its start time is being typed). To sort them, sort `cues` in your app before passing it.',
      'Pass `currentTime`, and the row showing at that time is marked (the background and the border change color, and the number becomes bold). “Add caption” then makes a 2-second row at that position, placed where it fits in order of time. Without it, the row is made after the last row.',
      'Pass `onSeek`, and each row gets “Go to”. The start time of the row arrives, so set it as the `currentTime` of the video.',
      'Pass `duration`, and the times are kept within it.',
      'After a row is added, focus moves to the text of the new row; after one is deleted, to the text of the next row. Adding and deleting are announced to screen readers.',
      'To go to and from files, use `parseCaptions(text)` and `formatCaptions(cues, format)`. Reading tells WebVTT and SRT apart. Writing defaults to WebVTT (`\'srt\'` for SRT), sorts the rows by start time, earliest first, and leaves out rows whose text is empty.',
      'The written WebVTT can be passed to `tracks` of `VideoPlayer` (`URL.createObjectURL(new Blob([vtt], { type: \'text/vtt\' }))`).',
      'In a narrow container, the two times go on one line, and the text and the buttons go below them.',
    ],
  },
  keys: {
    timelineIntro: 'In the timeline, Tab moves in the order “toolbar → Seek → markers → clips” (inside the toolbar, ← → move between the controls). Markers come in order of time. Clips come from the top track down, in order of time. The handles at both ends follow right after the selected clip.',
    mixerIntro: 'In the mixer, Tab moves through each channel in the order “Pan → Volume → Mute → Solo”. A thumb goes up by one step with → and ↑, and down with ← and ↓ (Page Up / Page Down for a larger amount, Home / End to go to either end). Enter or Space toggles a button.',
    timelineCaption: 'Timeline keyboard interaction',
    timelineRows: [
      { key: 'Enter / Space', action: 'Selects the clip / deselects it (on a marker, it reports the press)' },
      { key: 'Alt + ← / →', action: 'Moves the clip or the marker by one step (a clip jumps over a neighbor when it hits one)' },
      { key: 'Alt + ↑ / ↓', action: 'Moves the clip to the nearest gap on the track above / below (in the same group)' },
      { key: 'Delete / Backspace', action: 'Deletes the focused clip (when `onClipRemove` is passed)' },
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
      { part: 'CaptionEditor', when: 'Where timed caption rows are edited (touching up a transcript, making captions for a video)' },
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
  onClipRemove={({ clip }) => removeClip(clip.id)}
/>`,
  markersCodeCaption: 'Markers usage',
  markersCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="Intro video"
  tracks={tracks}
  duration={30}
  currentTime={time}
  onSeek={setTime}
  markers={markers} // [{ id, time, title }] (seconds)
  onMarkerSelect={(marker) => setTime(marker.time)}
  // The component does not rewrite markers. Your app receives the report and rebuilds the array
  onMarkerChange={({ marker, time }) => moveMarker(marker.id, time)}
  onMarkerAdd={(time) => addMarker(time)} // The playback position in seconds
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
  captionsCodeCaption: 'Caption editor usage',
  captionsCode: `import { CaptionEditor, formatCaptions, parseCaptions } from '@genelab/gassan';

// Turn the transcription result (WebVTT or SRT) into an array of rows
const [cues, setCues] = useState(() => parseCaptions(transcript));

<CaptionEditor
  label="Captions"
  cues={cues}
  onCuesChange={setCues} // The array after the change arrives
  duration={video.duration}
  currentTime={time} // The row showing at this time is marked
  onSeek={(at) => (video.currentTime = at)}
/>

// When saving
const vtt = formatCaptions(cues); // Pass 'srt' for SRT`,
  a11yCaption: 'How the waveform, the timeline, the mixer and the caption editor behave',
} satisfies typeof ja;
