import type ja from '../../ja/demos/sortableColumns';

export default {
  label: 'Table column order',
  columns: ['Name', 'Status', 'Owner', 'Due date', 'Amount'],
  order: 'Current order: {0}',
  comments: {
    scroll: 'A horizontal list does not wrap. When it does not fit, scroll it with ScrollArea',
  },
} satisfies typeof ja;
