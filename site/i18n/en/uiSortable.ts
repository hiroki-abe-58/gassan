import type ja from '../ja/uiSortable';

export default {
  lead: 'Components for screens where the user decides the order: a list for reordering steps or settings, and a kanban board for moving work between columns. In both, items move not only by dragging but just as well from a menu and from the keyboard.',
  sortable: {
    title: 'Sortable lists',
    intro: 'SortableList places a handle in front of each item. Drag the handle, and a copy of the item follows the pointer while the original moves ahead to where it will land. On release, onReorder passes the order after the move. Your app holds the order.',
    exampleTitle: 'Steps to publish',
    exampleDescription: 'Drag a handle up or down. Press a handle, and a menu opens with “Move back one”, “Move forward one”, “Move to the start” and “Move to the end”.',
    horizontalTitle: 'Horizontal lists',
    horizontalDescription: 'orientation="horizontal" lays the items out in a single row. Use it where the order of table columns or tabs is decided.',
    keysCaption: 'Handle interaction',
    head: { key: 'Input', action: 'Action' },
    rows: [
      { key: 'Drag', action: 'The item moves to where it will land. Release to confirm, or press Esc to cancel' },
      { key: 'Enter / Space, or click / tap', action: 'Opens a menu for choosing where to move the item' },
      { key: 'Alt + ↑ ↓ (← → in a horizontal list)', action: 'Moves the item one position at a time' },
    ],
    notes: [
      'The menu and the keys are always there, so that people who cannot drag can reorder too (WCAG 2.5.7). Do not hide the handle and make the list drag-only.',
      'Every move announces the name and the new position, as in “Moved Publish to position 2 of 5”. Pass itemLabel a name that tells the items apart.',
      'Dragging close to an edge of the container scrolls it. Even in a long list, you can scroll while choosing where to drop.',
      'A horizontal list does not wrap. It cannot be used to reorder a grid that wraps onto several rows.',
    ],
  },
  kanban: {
    title: 'Kanban board',
    intro: 'KanbanBoard lays columns out side by side and moves cards within a column and between columns. Moving works the same way as in a sortable list, with “Move to …” items for the other columns added to the handle’s menu. After a move, onMove passes the columns as they stand after it.',
    exampleTitle: 'Development board',
    exampleDescription: 'Drag a card by its handle to another column. A card can be dropped on an empty column too. When the columns do not fit, the board scrolls sideways.',
    keysCaption: 'Card handle interaction',
    head: { key: 'Input', action: 'Action' },
    rows: [
      { key: 'Drag', action: 'Moves the card within its column or to another one. The column the card is over changes its border color' },
      { key: 'Enter / Space, or click / tap', action: 'Opens a menu with the moves within the column and “Move to …” (to the start of another column)' },
      { key: 'Alt + ↑ ↓', action: 'Moves the card one position at a time within its column' },
      { key: 'Alt + ← →', action: 'Moves the card to the same position in the neighboring column (or to the end if there is no such position)' },
    ],
    notes: [
      'A card’s content can be rendered freely with renderItem. Put the action that opens a card inside the content, as a link or a button (do not make the whole card pressable; it gets mistaken for the handle).',
      'To place an action such as “Add a card” at the bottom of a column, pass columnFooter.',
      'The component holds no rules for counting the cards in a column or capping them. Your app looks at the result it receives in onMove and decides whether to accept it (if columns is not changed, the card goes back to where it was).',
    ],
  },
  choose: {
    title: 'Which to use',
    tableCaption: 'Choosing between the reordering components',
    head: { part: 'Component', when: 'When to use' },
    rows: [
      { part: 'SortableList', when: 'Where the order of a single sequence is decided (steps, priorities, table columns, items shown on the home screen)' },
      { part: 'KanbanBoard', when: 'Where work or deals move between columns, one per status (tasks, hiring stages, deal stages)' },
      { part: 'DataTable sorting', when: 'Where rows are only re-sorted by value (the user is not deciding the order)' },
    ],
  },
  codeCaption: 'Usage',
  code: "import { KanbanBoard, SortableList } from '@genelab/gassan';\n\n// Sortable list (your app holds the order)\n<SortableList\n  label=\"Steps to publish\"\n  items={steps}\n  itemKey={(step) => step.id}\n  itemLabel={(step) => step.title}\n  renderItem={(step) => <StepRow step={step} />}\n  onReorder={(next) => setSteps(next)}\n/>\n\n// Kanban board\n<KanbanBoard\n  label=\"Development board\"\n  columns={columns} // [{ id: 'todo', label: 'To do', items: [...] }, ...]\n  itemKey={(task) => task.id}\n  itemLabel={(task) => task.title}\n  renderItem={(task) => <TaskCard task={task} />}\n  onMove={(next, move) => {\n    setColumns(next);\n    save(move); // { id, from: { column, index }, to: { column, index } }\n  }}\n/>",
  a11yCaption: 'How reordering behaves',
} satisfies typeof ja;
