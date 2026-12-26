import type ja from '../../ja/demos/tableOfContentsBasic';

export default {
  bodyLabel: 'Content',
  install: 'Installation',
  npm: 'Install the package',
  cdn: 'Load from a CDN',
  usage: 'Usage',
  faq: 'Frequently asked questions',
  installText: 'There are two ways: installing the package, and loading from a CDN. If you have a build setup, install the package.',
  npmText: 'Install it with your package manager, and load the styles once at the entry point of your app. Only the components you use end up in the bundle.',
  cdnText: 'On pages with no build step, load the styles and the script from a CDN. Always pin the version number.',
  usageText: 'Import a component and place it on the screen. The language of the labels and the colors are decided once, at the outermost level. You do not have to pass them again to each component.',
  faqText: 'Answers to questions such as whether it works in old browsers and whether it can be rendered on the server are collected here.',
  comments: {
    items: 'Pass the id and text of each heading, in the order they appear in the body',
    level: 'An item with level: 3 goes under the item before it',
    scroller: 'The section being read is tracked even when the body scrolls inside a container',
  },
} satisfies typeof ja;
