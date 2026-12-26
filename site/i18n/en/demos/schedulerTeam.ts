import type ja from '../../ja/demos/schedulerTeam';

export default {
  label: 'Team schedule',
  titles: ['Stand-up', 'Design review', 'Team lunch', 'Trip to Osaka', 'Release', 'Retrospective', 'Hiring interview'],
  hint: 'Drag an event to another day, or press it to change its date and time.',
  changed: 'Changed the date and time of “{0}”.',
  locked: '“{0}” cannot be moved.',
  editTitle: 'Change date and time',
  day: 'Date',
  lastDay: 'Last day',
  from: 'Starts',
  to: 'Ends',
  cancel: 'Cancel',
  save: 'Save',
  comments: {
    events: 'You own the events. A date alone is an all-day event; add T and a time for a timed one',
    change: 'The result of a drag or Alt + arrow. Take it and update events',
    select: 'Put date and time fields in the window you open, so they can be changed without dragging',
  },
} satisfies typeof ja;
