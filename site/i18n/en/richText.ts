import type ja from '../ja/richText';

export default {
  lead: 'RichTextEditor is a field for writing with bold, headings, bulleted lists, quotes, code and links. Its value is HTML made of a fixed set of elements, and RichTextContent displays it safely. It suits the body of articles and notices, comments, and product descriptions.',
  gallery: {
    title: 'Examples',
    intro: 'You can limit the tools with `tools`. A field with fewer tools does not take in the other formats, even from pasted text.',
    items: {
      basic: 'All tools',
      compact: 'Fewer tools (for comments)',
      disabled: 'Disabled',
    },
    samples: {
      placeholder: 'Write the body',
      commentPlaceholder: 'Write a comment',
      disabledValue: '<p>A published article <strong>cannot be edited here</strong>.</p>',
    },
  },
  page: {
    title: 'In a form',
    intro: 'Inside `Modal.Field`, the label becomes the name of the field, and the description and the error are tied to it too. Save the HTML you receive in `onValueChange` as it is, and pass it to `RichTextContent` to display it.',
    exampleTitle: 'Notice body',
    exampleDescription: 'What you write appears as it is in the display and the value below. Copy text from another page and paste it, and colors and font sizes are dropped; only structure such as headings and bulleted lists remains.',
  },
  formats: {
    title: 'Tools and the elements in the value',
    intro: 'The value contains only the elements in the table below, plus paragraphs (`p`), list items (`li`), line breaks (`br`) and inline code (`code`). No attributes are kept other than the `href` of a link.',
    tableCaption: 'Tools and the elements they write to the value',
    head: { tool: 'Name in tools', element: 'Element in the value', note: 'Notes' },
    notes: {
      bold: 'Normalized to `strong`, even when passed as `b`',
      italic: 'Normalized to `em`, even when passed as `i`',
      underline: '',
      strike: '`strike` and `del` are normalized to `s` too',
      link: 'The address must be http, https, mailto or tel, or start with `/` or `#`. Attributes such as `target` are not kept',
      heading: '`h1` is normalized to `h2` (so it does not clash with the page title)',
      subheading: '`h4` to `h6` are normalized to `h3`',
      bulletList: '',
      numberList: '',
      quote: 'Contains paragraphs',
      codeBlock: 'Contains only text and line breaks',
    },
  },
  content: {
    title: 'Displaying, and checking on the server',
    body: [
      'Pass the saved HTML to `RichTextContent`. It does not inject the HTML; it builds React elements from the fixed set of elements only, so even if the content was altered after it was saved, scripts and event attributes are never rendered.',
      'Run a value received on the server through `sanitizeRichText` before saving it. A value sent without going through the editor ends up in the same form too. The function does not use the DOM, so it runs on the server as is. Pass `tools`, and it keeps only the formats the field allows.',
      'Displayed text breaks at phrase boundaries. Inside code, it appears exactly as written.',
    ],
  },
  keys: {
    title: 'Keyboard interaction',
    tableCaption: 'RichTextEditor keyboard interaction',
    head: { key: 'Key', action: 'Action' },
    rows: [
      { key: 'Ctrl / ⌘ + B, I, U', action: 'Bold, italic, underline (only those among the tools)' },
      { key: 'Ctrl / ⌘ + K', action: 'Opens the link window. If the caret is inside a link, the current link address is filled in' },
      { key: 'Ctrl / ⌘ + Z', action: 'Undo' },
      { key: 'Ctrl / ⌘ + Shift + Z, Ctrl + Y', action: 'Redo' },
      { key: 'Enter', action: 'Starts a new paragraph or the next list item. In an empty list item, an empty paragraph inside a quote, or an empty last line of a code block, returns to a paragraph' },
      { key: 'Shift + Enter', action: 'Inserts a line break without starting a new paragraph' },
      { key: 'Backspace', action: 'At the start of a heading, list item, quote or code block, turns that line back into a paragraph' },
      { key: 'Tab', action: 'Moves on to the next component. Focus is not trapped in the field' },
      { key: 'Shift + Tab', action: 'Moves to the toolbar. Choose a tool with ← →, and jump to either end with Home / End' },
      { key: 'Esc', action: 'Closes only the link window and returns to the field. The modal around it stays open' },
    ],
  },
  behavior: {
    title: 'Value, pasting and undo',
    body: [
      '`onValueChange` receives HTML tidied into the fixed set of elements. With no text at all, it is an empty string, so a required check only has to see whether the value is empty.',
      'Pasted HTML goes through the same sanitizing function before it enters the field. Colors, font sizes, scripts and images are dropped; only structure such as headings and bulleted lists remains. Inside a code block, it goes in as plain text.',
      'The field keeps its own undo history. Characters typed in a row are undone as one step, while each change made with a tool and each paste is undone as a step of its own.',
      'During IME composition (Japanese, Chinese, Korean and so on), the field does not rewrite its content. The Enter that commits a conversion does not return the line to a paragraph either.',
      'There are no tools for images, tables or nested lists, and no drag and drop. Nested lists in a value you pass in are kept as they are.',
    ],
  },
  a11yCaption: 'Specification items rich text satisfies',
} satisfies typeof ja;
