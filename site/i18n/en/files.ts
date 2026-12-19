import type ja from '../ja/files';

export default {
  lead: 'A file manager and CSV import. The “store, find and tidy up files” and “bring in spreadsheet data in bulk” jobs that come with every business app, ready to place inside the app shell (P-12). Storing the files and saving the data stay with your app; the pages only hand over the location and the actions, keep the flow going and announce the state.',
  manager: {
    title: 'File manager',
    intro: 'A page that stacks the folder breadcrumbs, a search field and a view switch, the file browser (U-44), the upload progress (U-45) and the storage used. It takes the current folder as `path` (the folders from the top down) and its contents as `items`. Pressing a folder calls `onNavigate`, so take it and swap `path` and `items`. Only the actions you pass appear: `onUpload` adds the “Upload” button and the drop zone, `onCreateFolder` adds “New folder”, and `onRename` and `onDelete` add “Rename” and “Delete” to each item’s menu. If any of them returns an error message (`{ error }`), the message is shown in the dialog and the dialog stays open. Moving to another folder clears the selected items and moves focus to the current folder in the breadcrumbs.',
    code: `import { useState } from 'react';
import { FileManagerPage, type FileFolder } from '@genelab/gassan';

import { createFolder, deleteItems, renameItem, useFolder, useUploads } from './api'; // Reads and changes the contents of a folder

export function Files() {
  const [path, setPath] = useState<FileFolder[]>([]); // The folders from the top down. Empty means the top level
  const [search, setSearch] = useState('');
  const folderId = path.at(-1)?.id ?? null;
  const { items, isLoading, usage } = useFolder(folderId, search);
  const uploads = useUploads(folderId);
  return (
    <FileManagerPage
      path={path}
      onNavigate={(id) => {
        // A folder in the breadcrumbs goes back up to it; a folder in the list goes one level down
        const index = path.findIndex((folder) => folder.id === id);
        const opened = items.find((item) => item.id === id);
        setPath(id === null ? [] : index >= 0 ? path.slice(0, index + 1) : opened ? [...path, { id, name: opened.name }] : path);
        setSearch('');
      }}
      items={items}
      loading={isLoading}
      search={search}
      onSearch={setSearch}
      onOpenFile={(item) => window.open(\`/files/\${item.id}\`)}
      onUpload={uploads.start}
      uploads={uploads.items}
      onUploadCancel={uploads.cancel}
      onUploadRetry={uploads.retry}
      onUploadRemove={uploads.remove}
      // Return an error message, and it is shown in the dialog, which stays open
      onCreateFolder={async (name) => ((await createFolder(folderId, name)).ok ? undefined : { error: 'A folder with this name already exists' })}
      onRename={(item, name) => renameItem(item.id, name)}
      onDelete={(targets) => deleteItems(targets.map((item) => item.id))}
      usage={usage} // { used, total } (bytes)
    />
  );
}`,
  },
  import: {
    title: 'CSV import',
    intro: 'A page that moves through four steps: Choose a file → Match columns → Review → Done. Pass the fields to import into as `fields`, and it matches the columns to them from the file’s header (alternative names can be listed in `aliases`) and checks each row against the required values and `validate`. Rows that need fixing are shown before the import, by their row number in the file. `onImport` receives only the rows with nothing to fix, as objects keyed by each field’s `key`. Return the rows the server rejected as `failures` (the position within the rows passed, and the reason), and they appear in the Done step. The file is read in the browser, and the encoding (UTF-8, Shift_JIS or UTF-16) and the delimiter (comma, tab or semicolon) are detected.',
    code: `import { ButtonLink, ImportPage, type ImportField } from '@genelab/gassan';

const FIELDS: ImportField[] = [
  { key: 'company', label: 'Company name', required: true, aliases: ['Company', 'Organization'] },
  {
    key: 'email',
    label: 'Email address',
    aliases: ['Email', 'email'],
    validate: (value) => (value === '' || /^\\S+@\\S+\\.\\S+$/.test(value) ? null : 'Check the format of the email address'),
  },
  { key: 'seats', label: 'Seats', validate: (value) => (value === '' || /^[1-9]\\d*$/.test(value) ? null : 'Enter a number of 1 or more') },
];

export function ImportCustomers() {
  return (
    <ImportPage
      title="Import customers"
      fields={FIELDS}
      templateHref="/customers/template.csv"
      maxRows={5000}
      // rows is [{ company: 'Harlow Goods', email: '…', seats: '12' }, ...]. The values are passed as strings
      onImport={async (rows) => {
        const result = await api.importCustomers(rows);
        if (!result.ok) return { error: 'Couldn’t import the file. Wait a while and try again.' };
        // Return the rows the server rejected, each with its position in rows and the reason
        return { imported: result.created, failures: result.rejected.map((row) => ({ index: row.index, message: row.reason })) };
      }}
      doneActions={<ButtonLink href="/customers" variant="primary">Back to customers</ButtonLink>}
    />
  );
}`,
  },
  csv: {
    title: 'Reading and writing CSV',
    intro: 'The reading and writing that the import page uses is also available on its own. `readCsvFile` turns a file, and `parseCsv` a string, into an array of rows. `toCsv` turns an array of rows into a CSV string. It adds a BOM and CRLF so that spreadsheet software opens the result as is, and a cell that starts with a character that looks like a formula (`=` `+` `-` `@`) gets a single quote added in front, so that it is not run as a formula.',
    code: `import { parseCsv, readCsvFile, toCsv } from '@genelab/gassan';

// Read: commas and line breaks inside quotes are read, and the delimiter is detected from the first line
parseCsv('Company name,Notes\\n"Hartley Industrial, Inc.","Line 1\\nLine 2"');
// → [['Company name', 'Notes'], ['Hartley Industrial, Inc.', 'Line 1\\nLine 2']]

// Read from a file: if it cannot be read as UTF-8, it is read as Shift_JIS (change this with encoding)
const rows = await readCsvFile(file);

// Write: adds a BOM and CRLF, and keeps cells that look like formulas from being run as formulas
const csv = toCsv([
  ['Company name', 'Seats'],
  ['Harlow Goods', 12],
]);
const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));`,
  },
  samples: {
    nav: { files: 'Files' },
    files: {
      description: 'Files shared with your team.',
      names: {
        contracts: 'Contracts',
        design: 'Design',
        estimate: 'Quote_FY2026.pdf',
        minutes: 'Weekly minutes.docx',
        storefront: 'Storefront.jpg',
        sales: 'Sales_Oct.xlsx',
        memo: 'Notes.txt',
        nda: 'NDA.pdf',
        master: 'Master agreement.pdf',
        logo: 'Logo.png',
        banner: 'Banner_fall.png',
      },
      types: { folder: 'Folder', pdf: 'PDF', doc: 'Document', image: 'Image', sheet: 'Spreadsheet', text: 'Text', other: 'File' },
      download: 'Download',
      downloaded: 'Started downloading “{0}” (example)',
      opened: 'Opened “{0}” (example)',
      duplicate: 'An item with this name already exists',
      tooLarge: 'Larger than 20 MB',
    },
    import: {
      entry: 'Import CSV',
      title: 'Import customers',
      description: 'Add customers in bulk from a CSV file.',
      fields: { company: 'Company name', email: 'Email address', plan: 'Plan', seats: 'Seats' },
      aliases: { company: ['Company', 'Organization', 'company'], email: ['Email', 'email', 'e-mail'], seats: ['Licenses', 'seats'] },
      emailInvalid: 'Check the format of the email address',
      planInvalid: 'Enter Free, Pro or Business',
      seatsInvalid: 'Enter a number of 1 or more',
      duplicate: 'A company with this name is already registered',
      newCompanies: ['Juniper Trading', 'Brightside Studio'],
      back: 'Back to customers',
    },
  },
  a11yCaption: 'How the file manager and CSV import templates behave',
} satisfies typeof ja;
