import type ja from '../ja/uiFiles';

export default {
  lead: 'A list that lays out files and folders, and a list of the files being uploaded. Use them for file management, attachments and asset libraries. Your app holds both the items and the progress; the components only render them and report what was pressed, selected or dropped.',
  browser: {
    title: 'File browser',
    intro: 'FileBrowser lays out the items you pass (items) as a table (view="list") or a grid (view="grid"). Folders always come first, and the folders and the files are each in name order. In the table, press a column header to sort.',
    exampleTitle: 'Project files',
    exampleDescription: 'Switching the view keeps the selected items and the order. Press a name to open it, and choose the actions for an item from its “…”. Drag files from your computer over the list, and a drop zone covers it.',
    notes: [
      'The name becomes a button that calls onOpen. To make only folders openable, exclude files with canOpen (so that there is never a button that does nothing when pressed).',
      'Return the actions for each item from itemActions. They are listed in the “…” menu, so no action can be reached only by right-clicking. Pass actions that apply to all the selected items to bulkActions.',
      'Pass onDropFiles, and a drop zone covers the list only while files are being dragged. Dropping cannot be done from the keyboard, so always provide a separate button that does the same thing (“Upload”).',
      'Long names stay on one line and are cut off with “…”. Sizes are written in units that suit the language, and dates and times in the time zone of SiteProvider.',
      'Thumbnails (thumbnail) appear only in the grid view. They are treated as decoration, and the item’s name stays the file name.',
    ],
  },
  uploads: {
    title: 'Upload list',
    intro: 'UploadList lists the files being uploaded, one per row, and writes the overall progress to a live region. Your app does the uploading and passes the component each file’s status (status) and progress (progress, from 0 to 1).',
    exampleTitle: 'Uploads in progress',
    exampleDescription: 'One of the three fails partway through. Try a failed row again with “Retry”. “×” cancels a file that is waiting or uploading, and removes a row that has finished.',
    notes: [
      'While the progress is unknown, do not pass progress. The line sweeps along the track to show that the amount done is unknown, and the status is written in words.',
      'Pressing “Cancel” or “Remove” makes that row or the button disappear. Focus moves to the row now in the same position, or to the list itself when no rows are left.',
      'Files are chosen elsewhere: with FileDrop in a form field, or with the drop zone and a button of FileBrowser in a list. UploadList only takes care of the progress after they have been chosen.',
    ],
  },
  choose: {
    title: 'Which to use',
    tableCaption: 'Choosing between the file components',
    head: { part: 'Component', when: 'When to use' },
    rows: [
      { part: 'FileBrowser', when: 'Where files and folders are laid out to be opened, selected and acted on (file management, asset libraries)' },
      { part: 'UploadList', when: 'Where the progress of each chosen file is shown while it uploads' },
      { part: 'FileDrop', when: 'Where files are chosen in a form field (attachments, adding images)' },
      { part: 'TreeView', when: 'Where nested folders are browsed by expanding and collapsing them (navigation in a sidebar)' },
      { part: 'DataTable', when: 'Tables of records that are not files (customers, orders)' },
    ],
  },
  codeCaption: 'Usage',
  code: `import { Button, FileBrowser, UploadList } from '@genelab/gassan';

<FileBrowser
  label="Project files"
  items={items} // [{ id, name, kind: 'folder' }, { id, name, size, modified, type }, ...]
  view={view} // 'list' or 'grid'
  onOpen={(item) => (item.kind === 'folder' ? openFolder(item.id) : openFile(item))}
  selectable
  selected={selected}
  onSelectedChange={setSelected}
  bulkActions={(ids) => <Button size="sm" onClick={() => move(ids)}>Move</Button>}
  itemActions={(item) => [
    { value: 'rename', label: 'Rename', onSelect: () => rename(item) },
    { value: 'delete', label: 'Delete', tone: 'danger', onSelect: () => remove(item) },
  ]}
  onDropFiles={upload}
/>

<UploadList
  items={uploads} // [{ id, name, size, status: 'uploading', progress: 0.45 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>`,
  a11yCaption: 'How the file browser and the upload list behave',
} satisfies typeof ja;
