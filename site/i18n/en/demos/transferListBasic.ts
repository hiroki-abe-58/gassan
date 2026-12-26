import type ja from '../../ja/demos/transferListBasic';

export default {
  label: 'Member permissions',
  source: 'Available permissions',
  target: 'Granted permissions',
  labels: ['View', 'Comment', 'Edit', 'Publish', 'Manage members', 'Manage billing', 'Export'],
  descriptions: ['Can read articles and drafts', 'Can comment on articles', 'Can edit articles', 'Can publish and unpublish articles', 'Can invite and remove members', 'Always granted to the owner', 'Can export to CSV'],
  granted: 'Granted permissions:',
  comments: {
    items: 'A disabled item cannot be moved. It stays on the side it is on',
    summary: 'The value is an array of the chosen values, in the order of items',
  },
} satisfies typeof ja;
