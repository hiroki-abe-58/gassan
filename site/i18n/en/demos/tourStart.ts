import type ja from '../../ja/demos/tourStart';

export default {
  start: 'Take the tour',
  create: 'New project',
  search: 'Search',
  searchPlaceholder: 'Find a project',
  settings: 'Settings',
  welcomeTitle: 'Welcome',
  welcome: 'Three steps show you how to use this screen. Press Esc to close it at any time.',
  createTitle: 'Create a project',
  createBody: 'Create a new project from here.',
  searchTitle: 'Find a project',
  searchBody: 'Type part of a name to narrow the list.',
  settingsTitle: 'Change settings',
  settingsBody: 'Change notifications and members from here.',
  finished: 'You watched it to the end.',
  closed: 'You closed it partway through.',
  comments: {
    targets: 'The element to point at is passed as a ref or a CSS selector',
    close: 'The reason for closing arrives. “Done” on the last step is submit, Esc is esc, the close button is close-button',
    centre: 'A step without target appears in the center of the screen',
  },
} satisfies typeof ja;
