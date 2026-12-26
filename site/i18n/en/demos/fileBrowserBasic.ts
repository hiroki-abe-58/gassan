import type ja from '../../ja/demos/fileBrowserBasic';

export default {
  label: 'Project files',
  view: 'View',
  list: 'List',
  grid: 'Grid',
  names: ['Contracts', 'Photos', 'Quote_FY2026.pdf', 'Minutes.docx', 'Storefront.jpg', 'Notes.txt'],
  types: ['Folder', 'Folder', 'PDF', 'Document', 'Image', 'Text'],
  move: 'Move',
  rename: 'Rename',
  delete: 'Delete',
  hint: 'Press a name to open it. Choose the actions for an item from the “…” on its row.',
  opened: 'Opened “{0}”.',
  moved: 'Items received: {0}.',
  renamed: 'Renaming “{0}”.',
  deleted: 'Deleting “{0}”.',
  comments: {
    items: 'You own the items. Set kind to folder for a folder (folders always come first)',
    open: 'When a name is pressed. Go into the folder, or open the file',
    actions: 'Actions for each item. They are listed in the “…” menu',
    drop: 'Pass it, and a drop zone covers the list only while files are being dragged',
  },
} satisfies typeof ja;
