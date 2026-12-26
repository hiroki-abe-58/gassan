import type ja from '../ja/uiFiles';

export default {
  lead: '排列文件和文件夹的列表，以及正在上传的文件的列表。用于文件管理、附件、素材库。项目和进度都由使用方持有，组件只负责绘制，并通知按下了什么、选择了什么、拖入了什么。',
  browser: {
    title: '文件列表',
    intro: 'FileBrowser 把传入的项目（items）排列成表格（view="list"）或网格（view="grid"）。文件夹总是排在前面，各组之内按名称排序。在表格中，点击列标题即可排序。',
    exampleTitle: '资料文件',
    exampleDescription: '切换视图后，选中的项目和排列顺序保持不变。按下名称即可打开，从“…”选择针对各个项目的操作。把电脑里的文件拖到列表上，放置区就会覆盖在上面。',
    notes: [
      '名称是调用 onOpen 的按钮。如果只想让文件夹可以打开，就用 canOpen 把文件排除（不做按了也没有任何反应的按钮）。',
      '针对各个项目的操作由 itemActions 返回。它们会列在“…”菜单里，所以不会变成只有点击右键才够得到的操作。对选中的项目统一执行的操作，传给 bulkActions。',
      '传入 onDropFiles 后，只有在拖动文件期间，放置区才会覆盖在上面。拖放操作无法用键盘完成，所以一定要另外放一个做同样事情的按钮（“上传”）。',
      '较长的名称保持 1 行，用“…”省略。大小使用符合语言习惯的单位，日期和时间按 SiteProvider 的时区显示。',
      '缩略图（thumbnail）只在网格视图中显示。它被当作装饰，项目的名称仍然是文件的名称。',
    ],
  },
  uploads: {
    title: '上传列表',
    intro: 'UploadList 把正在上传的文件逐行排列，并把整体进度写进实时播报区域。上传由使用方负责，传给组件的是阶段（status）和进度（progress，0〜1）。',
    exampleTitle: '正在上传',
    exampleDescription: '3 个文件中有 1 个会中途失败。失败的行可以用“重新上传”重试。“×”对等待中和上传中的文件是取消上传，对已结束的行则是移除。',
    notes: [
      '进度未知期间，不传入 progress。进度条会变成“不知道进行了多少”的动画，阶段则用文字写出。',
      '按下“取消上传”或“移除”后，该行或按钮会消失。焦点会移到同一位置的行，如果已经没有行，则移到列表本身。',
      '选择文件的地方，在表单的输入栏里用 FileDrop，在列表里用 FileBrowser 的放置区和按钮。UploadList 只负责选择之后的进度。',
    ],
  },
  choose: {
    title: '如何选择',
    tableCaption: '如何选择处理文件的组件',
    head: { part: '组件', when: '使用场景' },
    rows: [
      { part: 'FileBrowser', when: '把文件和文件夹排列出来，用来打开、选择和操作的地方（文件管理、素材库）' },
      { part: 'UploadList', when: '上传所选文件期间，逐个显示进度的地方' },
      { part: 'FileDrop', when: '作为表单的输入栏，让用户选择文件的地方（添加附件、上传图片）' },
      { part: 'TreeView', when: '一边展开、折叠，一边沿着文件夹的层级查找的地方（侧边栏的导航）' },
      { part: 'DataTable', when: '不是文件的记录的表格（客户、订单）' },
    ],
  },
  codeCaption: '用法',
  code: `import { Button, FileBrowser, UploadList } from '@genelab/gassan';

<FileBrowser
  label="资料文件"
  items={items} // [{ id, name, kind: 'folder' }, { id, name, size, modified, type }, ...]
  view={view} // 'list' 或 'grid'
  onOpen={(item) => (item.kind === 'folder' ? openFolder(item.id) : openFile(item))}
  selectable
  selected={selected}
  onSelectedChange={setSelected}
  bulkActions={(ids) => <Button size="sm" onClick={() => move(ids)}>移动</Button>}
  itemActions={(item) => [
    { value: 'rename', label: '重命名', onSelect: () => rename(item) },
    { value: 'delete', label: '删除', tone: 'danger', onSelect: () => remove(item) },
  ]}
  onDropFiles={upload}
/>

<UploadList
  items={uploads} // [{ id, name, size, status: 'uploading', progress: 0.45 }, ...]
  onCancel={cancel}
  onRetry={retry}
  onRemove={dismiss}
/>`,
  a11yCaption: '文件列表与上传列表的行为',
} satisfies typeof ja;
