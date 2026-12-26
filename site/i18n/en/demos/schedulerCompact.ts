import type ja from '../../ja/demos/schedulerCompact';

export default {
  label: 'Publishing schedule',
  titles: ['New feature announcement', 'Pricing update', 'Case study article', 'Email newsletter', 'Year-end greetings'],
  hint: 'Press a count to open that day’s events.',
  opened: 'Opened “{0}”.',
  comments: {
    views: 'Limit the views on offer to Month and Agenda',
  },
} satisfies typeof ja;
