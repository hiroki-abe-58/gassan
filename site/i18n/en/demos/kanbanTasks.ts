import type ja from '../../ja/demos/kanbanTasks';

export default {
  label: 'Development board',
  columns: ['To do', 'In progress', 'In review', 'Done'],
  titles: ['Add search filters', 'Invoice PDF layout breaks', 'Rewrite the pricing page', 'Speed up the sign-in screen', 'Notification emails not arriving', 'Revisit the permissions table'],
  tags: ['Feature', 'Bug', 'Docs', 'Improvement', 'Bug', 'Feature'],
  owners: ['Olivia', 'Liam', 'Emma', 'Noah', 'Ava', 'Ethan'],
  hint: 'Drag a card by its handle to another column. Press the handle to move it from the menu instead.',
  moved: 'Moved “{0}” to “{1}”.',
} satisfies typeof ja;
