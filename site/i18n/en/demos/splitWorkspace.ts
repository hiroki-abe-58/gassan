import type ja from '../../ja/demos/splitWorkspace';

export default {
  sidebar: 'Folders',
  details: 'Details',
  hide: 'Collapse folders',
  show: 'Expand folders',
  collapsed: 'Folders: Collapsed',
  width: 'Folders: {0}px',
  folders: ['Inbox', 'Drafts', 'Sent', 'Invoices', 'Contracts', 'Minutes', 'Design', 'Archive'],
  body: 'Grab the line in between and drag it, and the width of the folders changes. You can also focus the line and move it with the arrow keys. Enter collapses it.',
  detailsBody: 'The pane below changes height with the divider between top and bottom.',
  comments: {
    height: 'The panes stretch to the full height of the container. Put the height on the container',
    nested: 'To split into 3 or more, put a SplitPane inside a pane',
  },
} satisfies typeof ja;
