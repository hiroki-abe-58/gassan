import type ja from '../../ja/demos/multiSelectTeam';

export default {
  label: 'Assignees',
  help: 'You can also search by handle or team. People on leave can’t be selected.',
  placeholder: 'Choose members',
  names: ['Misaki Sato', 'Daisuke Suzuki', 'Yui Takahashi', 'Sho Tanaka', 'Sakura Ito', 'Ken Watanabe (on leave)'],
  readings: ['msato', 'dsuzuki', 'ytakahashi', 'stanaka', 'sito', 'kwatanabe'],
  teams: ['Design', 'Engineering', 'Engineering', 'Sales', 'Support', 'Accounting'],
  none: 'No one is assigned yet',
  count: '{0} assigned',
  comments: {
    keywords: 'Put handles or teams in keywords, and the typed text matches those too',
    value: 'The value is an array of value in the order selected. Pass name, and a hidden input with that name is placed for each value',
  },
} satisfies typeof ja;
