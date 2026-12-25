import type ja from '../../ja/demos/timelineMarkers';

export default {
  label: 'Intro video',
  tracks: { video: 'Video', voice: 'Narration' },
  clips: { opening: 'Opening', interview: 'Interview', ending: 'Wrap-up', voice1: 'Narration 1', voice2: 'Narration 2' },
  names: { main: 'Main part', retake: 'Retake', ending: 'Wrap-up' },
  fresh: 'Marker',
  name: 'Name',
  time: 'Time',
  unit: 'sec',
  remove: 'Delete this marker',
  pick: 'Press a marker, and the playback position moves there and you can edit its name and time.',
  comments: {
    select: 'The pressed marker arrives. Here, it moves the playback position there and opens the fields below',
    move: 'The component does not rewrite markers. Receives the report and sets the time again',
    add: 'The playback position arrives in seconds. Adds a marker with a name, and opens the fields so it can be edited right away',
    fields: 'Lets the same change be made with numbers too (a path for people who cannot drag. WCAG 2.5.7)',
    remove: 'Deleting it also removes the button that was pressed. Moves focus to the hint text below',
  },
} satisfies typeof ja;
