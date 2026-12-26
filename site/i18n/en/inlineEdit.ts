import type ja from '../ja/inlineEdit';

export default {
  lead: 'InlineEdit is a component for rewriting a title or a name in place. It normally shows the value as text, and pressing it turns the same spot into an input field. You can fix the value without going to a settings screen, so it suits the headings of list and detail pages.',
  gallery: {
    title: 'Examples',
    intro: 'The display is a button that shows the text next to a pencil icon. It inherits its font size and weight from its surroundings, so it can sit inside a heading too.',
    items: {
      basic: 'Single line',
      empty: 'Empty (Not set)',
      multiline: 'Multiple lines',
      readOnly: 'Read-only',
    },
    samples: {
      label: 'Page title',
      value: 'Quarterly plan',
      noteLabel: 'Notes',
      note: 'Check the figures before next week’s regular meeting.\nSales and Accounting are in charge.',
    },
  },
  page: {
    title: 'On a page',
    intro: 'Your app does the saving in `onSave`. If it returns an error message, the message appears below the field, and you can keep editing with the typed text still there.',
    exampleTitle: 'Project details',
    exampleDescription: 'Save with the name empty, and you get an error. The summary can run to several lines. The owner is read-only.',
  },
  keys: {
    title: 'Keyboard interaction',
    tableCaption: 'InlineEdit keyboard interaction',
    head: { key: 'Key', action: 'Action' },
    rows: [
      { key: 'Enter / Space', action: 'On the display button, starts editing (with all the text selected)' },
      { key: 'Enter', action: 'Saves and returns to the display (not during IME composition). In a multiline field, inserts a line break' },
      { key: 'Ctrl / ⌘ + Enter', action: 'In a multiline field, saves and returns to the display' },
      { key: 'Esc', action: 'Cancels and returns to the display. The typed text is discarded. The modal around it stays open' },
      { key: 'Tab', action: 'Moves on to the “Save” and “Cancel” buttons. Just leaving the field neither saves nor cancels' },
    ],
  },
  behavior: {
    title: 'Saving and focus',
    body: [
      'Focus moves to the field when editing starts, and to the display button when it ends. Even with the keyboard alone, you never lose your place.',
      'If the value has not changed, it closes without calling `onSave`. While saving, the field is read-only, so nothing is sent twice.',
      'It does not save when you leave the field. If a slip of the finger, or just going to look at another field, changed the value, it would be saved without you noticing.',
    ],
  },
  a11yCaption: 'Specification items inline editing satisfies',
} satisfies typeof ja;
