import type ja from '../../ja/demos/timelineEdit';

export default {
  label: 'Intro video',
  tracks: { video: 'Video', voice: 'Narration', music: 'Music' },
  clips: { opening: 'Opening', interview: 'Interview', ending: 'Wrap-up', voice1: 'Narration 1', voice2: 'Narration 2', bgm: 'Background music' },
  start: 'Start',
  length: 'Length',
  unit: 'sec',
  pick: 'Select a clip to change its start and length as numbers. The music track is locked.',
  comments: {
    group: 'The group of a track. A clip can only move between tracks in the same group (a video clip does not move to an audio track)',
    locked: 'A locked track. It can be selected, but not moved',
    peaks: 'The waveform drawn inside the clip (the peaks of the audio, 0 to 1). Here they are made with a formula. From real audio, readAudioPeaks can make them. The peaks are stretched over the current length of the clip',
    remove: 'Deletes the selected clip (“Delete clip”, or Delete on the clip). Providing an undo is up to your app',
    place: 'The component does not rewrite tracks. Receives the report and places the clip again (it may also move to another track)',
    split: 'Splits the selected clip in two at the playback position. The second half gets a new id',
    bounds: 'The lower and upper limits of the number fields: from the end of the previous clip to the start of the next one',
    fields: 'Lets the same change be made with numbers too (a path for people who cannot drag. WCAG 2.5.7)',
  },
} satisfies typeof ja;
