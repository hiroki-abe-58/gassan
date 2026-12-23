import type ja from '../../ja/demos/postBasic';

export default {
  name: 'Aoi Sato',
  body: 'We decided to keep booking slots in place even when they are taken.\nRemove them, and the slot you were about to press turns into a different time under your finger.',
  imageAlt: 'A fractal pattern',
  copy: 'Copy link',
  report: 'Report',
  copied: 'Link copied',
  reported: 'Report received',
  comments: {
    date: 'Written like “12 minutes ago”; older than 7 days, it becomes a date. The absolute date and time is kept in title',
    handlers: 'A button appears only for each handler you pass. The values are held by your app',
    menu: 'Pass menu, and a menu button appears at the top right',
  },
} satisfies typeof ja;
