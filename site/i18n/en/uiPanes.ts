import type ja from '../ja/uiPanes';

export default {
  lead: 'The foundation components that screens are built on: a toolbar that gathers actions into one row, split panes you can drag to resize, navigation that sits at the bottom of a narrow screen, and a list that scrolls smoothly through thousands of items. They form the frame not only of admin screens but of any app that uses the whole screen, such as file managers, editors and phone apps.',
  toolbar: {
    title: 'Toolbar',
    intro: 'Toolbar groups the controls inside it into a single Tab stop. Even with 10 controls, Tab passes through in one press, and the arrow keys move between them. Anything can go inside (Button, IconButton, Menu, Select and so on), and nothing needs wrapping in a dedicated component.',
    exampleTitle: 'Formatting toolbar',
    exampleDescription: 'Enter with Tab and move with ← →. Home / End go to the ends. Controls that cannot be used, such as “Undo” while there is nothing to undo, are skipped.',
    keysCaption: 'Toolbar keyboard interaction',
    head: { key: 'Key', action: 'Action' },
    rows: [
      { key: 'Tab', action: 'Enters or leaves the toolbar (it stops on the one control that last had focus)' },
      { key: '← →', action: 'Moves to the previous or next control. At either end, it wraps around to the opposite end (↑ ↓ in a vertical toolbar)' },
      { key: 'Home / End', action: 'Moves to the first or last control' },
    ],
    notes: [
      'On controls that use the arrow keys themselves, such as text fields, radios and sliders, the toolbar does not take the arrows away. If you include one, keep it to one and place it last.',
      'For a control where you want to explain why it cannot be used, use aria-disabled instead of disabled. Focus still stops on it, so the reason can be read.',
      'Give aria-pressed to buttons that have a pressed state. Inside a toolbar, the state is also shown by the background color and the text color.',
    ],
  },
  split: {
    title: 'Split panes',
    intro: 'SplitPane places 2 panes side by side, and the divider between them resizes one of them. Only one pane (primary) holds a size; the other fills the rest. Add collapsible, and the pane can be collapsed.',
    exampleTitle: 'Folders, content and details',
    exampleDescription: 'The divider between left and right changes the width of the folders, and the one between top and bottom changes the height of the details. You can also focus a divider and move it with the arrow keys.',
    keysCaption: 'Divider keyboard interaction',
    head: { key: 'Key', action: 'Action' },
    rows: [
      { key: '← → (↑ ↓ when stacked vertically)', action: 'Moves by step (16px by default)' },
      { key: 'Home / End', action: 'Goes to the lower limit (min) or the upper limit (max)' },
      { key: 'Enter', action: 'With collapsible, collapses the pane or restores its previous size' },
    ],
    notes: [
      'A pane only clips its content; it does not scroll. To scroll content that overflows, place a ScrollArea inside the pane (placed directly under the pane, it stretches to the pane’s full height).',
      'To remember the size, receive it in onSizeChange and save it, then pass it to defaultSize the next time the screen opens.',
      'The area you can grab is 4px on each side of the line (12px for a finger). The line itself stays 1px, and it turns the accent color when the pointer is over the grabbable area.',
      'To split into 3 or more, put a SplitPane inside a pane.',
    ],
  },
  bottomNav: {
    title: 'Bottom navigation',
    intro: 'BottomNav is the navigation for moving between the main screens of an app on a narrow screen. Keep it to 3 to 5 items, and always show the name below the icon. On wide screens, leave it to the navigation sidebar (AppShell) and show this only on narrow ones.',
    exampleTitle: 'A phone app',
    exampleDescription: 'Open “Inbox”, and the count badge disappears. The badge is decoration; for screen readers, it is added to the name as “Inbox 3 unread”.',
    notes: [
      'An item given href becomes a link, and one without it becomes a button. Either way, pressing it calls onSelect.',
      'Add fixed, and it is pinned to the bottom edge of the screen and keeps clear of the device’s bottom inset. Leave space below the content equal to the height of the navigation.',
      'With 6 or more items, it warns during development (on a 320px-wide screen the names do not fit, and people press the wrong item).',
    ],
  },
  virtualList: {
    title: 'Long lists',
    intro: 'VirtualList puts only the items visible in the viewport, plus those just before and after, in the DOM. Even with 10,000 items it renders only a dozen or so, and scrolling is left to the browser (the bar is the same as ScrollArea’s). Item heights are decided up front.',
    exampleTitle: '10,000 orders',
    exampleDescription: 'However far you scroll, only the dozen or so visible rows are in the DOM. The buttons above use scrollToIndex to scroll until that item is in view.',
    notes: [
      'Each item carries the total count and its position (aria-setsize / aria-posinset). Even when some items are not rendered, it reads as “42 of 10000”.',
      'If the height differs from item to item, pass a function to itemSize. Set columns to 2 or more, and it becomes a grid (a list of photos, for example).',
      'onRangeChange is called every time the visible range changes. You can use it to load more as the last item gets close.',
      'Do not use it for tables with rows and columns. For lists that need row selection or sorting, use DataTable and pagination.',
    ],
  },
  choose: {
    title: 'Which to use',
    tableCaption: 'Choosing between the foundation components',
    head: { part: 'Component', when: 'When to use' },
    rows: [
      { part: 'Toolbar', when: 'Where 3 or more actions on the same target sit side by side (formatting, switching views, actions on selected rows)' },
      { part: 'SplitPane', when: 'Where 2 panes are viewed at the same time and the user should decide the proportions, such as a list and its content, or a canvas and its properties' },
      { part: 'BottomNav', when: 'On narrow screens, where there are 3 to 5 main screens' },
      { part: 'VirtualList', when: 'Where a list of more than a few hundred items should be shown continuously, without pagination (logs, history, photos)' },
    ],
  },
  codeCaption: 'Usage',
  code: "import { BottomNav, IconButton, ScrollArea, SplitPane, Toolbar, ToolbarGroup, VirtualList } from '@genelab/gassan';\n\n// Toolbar (anything can go inside)\n<Toolbar label=\"Formatting\">\n  <ToolbarGroup label=\"Text\">\n    <IconButton label=\"Bold\" aria-pressed={bold} onClick={toggleBold}>\n      <BoldIcon />\n    </IconButton>\n    <IconButton label=\"Italic\" aria-pressed={italic} onClick={toggleItalic}>\n      <ItalicIcon />\n    </IconButton>\n  </ToolbarGroup>\n</Toolbar>\n\n// Split panes (put the height on the container)\n<div style={{ blockSize: 480 }}>\n  <SplitPane\n    label=\"Folders\"\n    defaultSize={240}\n    collapsible\n    start={\n      <ScrollArea label=\"Folders\">\n        <FolderTree />\n      </ScrollArea>\n    }\n    end={<Messages />}\n  />\n</div>\n\n// Bottom navigation\n<BottomNav label=\"Main\" items={items} current={screen} onSelect={setScreen} fixed />\n\n// Long list\n<VirtualList\n  label=\"Order history\"\n  count={orders.length}\n  itemSize={44}\n  height={400}\n  renderItem={(index) => <OrderRow order={orders[index]} />}\n/>",
  a11yCaption: 'How the foundation components behave',
} satisfies typeof ja;
