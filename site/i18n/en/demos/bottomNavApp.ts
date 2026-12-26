import type ja from '../../ja/demos/bottomNavApp';

export default {
  label: 'Main',
  home: 'Home',
  search: 'Search',
  inbox: 'Inbox',
  account: 'Account',
  unread: '3 unread',
  homeBody: 'The bottom navigation moves between the main screens.',
  searchBody: 'The name always shows below the icon.',
  inboxBody: 'Open it, and the count badge disappears.',
  accountBody: 'Keep it to 3 to 5 items.',
  comments: {
    badge: 'The count badge is decoration. Add badgeLabel for screen readers (0 is not shown)',
    place: 'Add fixed to pin it to the bottom edge of the screen',
  },
} satisfies typeof ja;
