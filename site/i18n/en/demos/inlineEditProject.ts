import type ja from '../../ja/demos/inlineEditProject';

export default {
  title: 'Project name',
  titleValue: 'Campaign page for the new spring products',
  titleEmpty: 'Enter a project name',
  summary: 'Summary',
  summaryPlaceholder: 'Write a summary',
  owner: 'Owner',
  ownerValue: 'Misaki Sato',
  comments: {
    save: 'Your app does the saving. Return an error message ({ error }), and it appears below the field and editing continues',
    multiline: 'A multiline field. Enter inserts a line break; save with Ctrl / ⌘ + Enter or the “Save” button',
    readOnly: 'People without permission see only the value, with the same look',
  },
} satisfies typeof ja;
