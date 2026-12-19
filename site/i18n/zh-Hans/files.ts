import type ja from '../ja/files';

export default {
  lead: '文件管理，以及 CSV 导入。这是业务应用里少不了的“存放、查找、整理文件”和“批量录入电子表格的数据”，做成了可以放进应用外框（P-12）中的内容。文件的保存和数据的录入都留给应用自己处理，页面只负责传出位置和操作、维持流程、播报状态。',
  manager: {
    title: '文件管理',
    intro: '由文件夹路径、搜索栏与视图切换、文件列表（U-44）、上传进度（U-45）和已用空间叠放而成的页面。当前文件夹通过 `path`（从上到下依次排列的文件夹）接收，其中的内容通过 `items` 接收。按下文件夹时会调用 `onNavigate`，接收后替换 `path` 和 `items`。只有传入了的操作才会显示。传入 `onUpload` 会出现“上传”按钮和拖放用的放置区，传入 `onCreateFolder` 会出现“新建文件夹”，传入 `onRename` 和 `onDelete` 会在项目的菜单里出现“重命名”和“删除”。无论哪一个，返回失败的文字（`{ error }`）时，都会显示在窗口中，并且不关闭窗口。切换文件夹后，已选中的项目会取消选中，焦点移到路径中的当前文件夹。',
    code: `import { useState } from 'react';
import { FileManagerPage, type FileFolder } from '@genelab/gassan';

import { createFolder, deleteItems, renameItem, useFolder, useUploads } from './api'; // 读取、更改文件夹中的内容

export function Files() {
  const [path, setPath] = useState<FileFolder[]>([]); // 从上到下依次排列的文件夹。为空则是最上层
  const [search, setSearch] = useState('');
  const folderId = path.at(-1)?.id ?? null;
  const { items, isLoading, usage } = useFolder(folderId, search);
  const uploads = useUploads(folderId);
  return (
    <FileManagerPage
      path={path}
      onNavigate={(id) => {
        // 如果是路径中的文件夹，就返回到那里；如果是列表中的文件夹，就前进 1 层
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
      // 返回失败的文字时，会显示在窗口中，并且不关闭窗口
      onCreateFolder={async (name) => ((await createFolder(folderId, name)).ok ? undefined : { error: '已有同名的文件夹' })}
      onRename={(item, name) => renameItem(item.id, name)}
      onDelete={(targets) => deleteItems(targets.map((item) => item.id))}
      usage={usage} // { used, total }（字节）
    />
  );
}`,
  },
  import: {
    title: 'CSV 导入',
    intro: '选择文件 → 对应列 → 确认内容 → 完成，按这 4 步进行的页面。把导入目标的字段通过 `fields` 传入后，会根据文件的标题行匹配列（可以在 `aliases` 中写别名），并用必填的值和 `validate` 逐行校验。需要修改的行，会在导入之前按文件中的行号显示出来。传给 `onImport` 的只有不需要修改的行，形式是以字段的 `key` 为键的对象。被服务器拒绝的行，通过 `failures`（在所传行中的位置和原因）返回后，会显示在最后的完成步骤中。文件在浏览器中读取，字符编码（UTF-8、Shift_JIS、UTF-16）和分隔符（逗号、制表符、分号）会自动识别。',
    code: `import { ButtonLink, ImportPage, type ImportField } from '@genelab/gassan';

const FIELDS: ImportField[] = [
  { key: 'company', label: '公司名称', required: true, aliases: ['公司', '公司名'] },
  {
    key: 'email',
    label: '邮箱地址',
    aliases: ['邮箱', 'email'],
    validate: (value) => (value === '' || /^\\S+@\\S+\\.\\S+$/.test(value) ? null : '请检查邮箱地址的格式'),
  },
  { key: 'seats', label: '席位数', validate: (value) => (value === '' || /^[1-9]\\d*$/.test(value) ? null : '请输入不小于 1 的数字') },
];

export function ImportCustomers() {
  return (
    <ImportPage
      title="导入客户"
      fields={FIELDS}
      templateHref="/customers/template.csv"
      maxRows={5000}
      // rows 是 [{ company: '周记商行', email: '…', seats: '12' }, ...]。值保持字符串原样传入
      onImport={async (rows) => {
        const result = await api.importCustomers(rows);
        if (!result.ok) return { error: '导入失败。请稍后再试。' };
        // 被服务器拒绝的行，以在 rows 中的位置和原因返回
        return { imported: result.created, failures: result.rejected.map((row) => ({ index: row.index, message: row.reason })) };
      }}
      doneActions={<ButtonLink href="/customers" variant="primary">返回客户列表</ButtonLink>}
    />
  );
}`,
  },
  csv: {
    title: 'CSV 的读写',
    intro: '导入页面所用的读写功能，也可以单独使用。`readCsvFile` 把文件、`parseCsv` 把字符串转换成行的数组。`toCsv` 把行的数组转换成 CSV 字符串。为了能直接用电子表格软件打开，会加上 BOM 和 CRLF；以看起来像公式的字符（`=` `+` `-` `@`）开头的单元格，会在开头加 1 个单引号，不让它被当作公式执行。',
    code: `import { parseCsv, readCsvFile, toCsv } from '@genelab/gassan';

// 读取：能读出引号中的逗号和换行，分隔符从第 1 行识别
parseCsv('公司名称,备注\\n"青山, 工业","第 1 行\\n第 2 行"');
// → [['公司名称', '备注'], ['青山, 工业', '第 1 行\\n第 2 行']]

// 从文件读取：无法按 UTF-8 读取时，就按 Shift_JIS 读取（可以用 encoding 更改）
const rows = await readCsvFile(file);

// 导出：加上 BOM 和 CRLF，看起来像公式的单元格不会被当作公式执行
const csv = toCsv([
  ['公司名称', '席位数'],
  ['周记商行', 12],
]);
const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));`,
  },
  samples: {
    nav: { files: '文件' },
    files: {
      description: '团队共享的文件。',
      names: {
        contracts: '合同',
        design: '设计',
        estimate: '报价单_2026年度.pdf',
        minutes: '例会纪要.docx',
        storefront: '店铺外观.jpg',
        sales: '销售额_10月.xlsx',
        memo: '备忘录.txt',
        nda: '保密协议.pdf',
        master: '框架合同.pdf',
        logo: '标志.png',
        banner: '横幅_秋季.png',
      },
      types: { folder: '文件夹', pdf: 'PDF', doc: '文档', image: '图片', sheet: '表格', text: '文本', other: '文件' },
      download: '下载',
      downloaded: '已开始下载“{0}”（示例）',
      opened: '已打开“{0}”（示例）',
      duplicate: '已有同名的项目',
      tooLarge: '超过 20 MB',
    },
    import: {
      entry: '导入 CSV',
      title: '导入客户',
      description: '从 CSV 文件批量添加客户。',
      fields: { company: '公司名称', email: '邮箱地址', plan: '套餐', seats: '席位数' },
      aliases: { company: ['公司', '公司名', 'company'], email: ['邮箱', 'email', 'e-mail'], seats: ['席位', 'seats'] },
      emailInvalid: '请检查邮箱地址的格式',
      planInvalid: '请输入 Free、Pro、Business 其中之一',
      seatsInvalid: '请输入不小于 1 的数字',
      duplicate: '已有同名的公司',
      newCompanies: ['嘉禾商贸', '晨光工坊'],
      back: '返回客户列表',
    },
  },
  a11yCaption: '文件管理与 CSV 导入模板的行为',
} satisfies typeof ja;
