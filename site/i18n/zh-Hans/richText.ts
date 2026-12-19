import type ja from '../ja/richText';

export default {
  lead: 'RichTextEditor 是可以加上粗体、标题、项目符号列表、引用、代码和链接来书写的输入框。值是只含规定元素的 HTML，由 RichTextContent 安全地显示出来。适合用于文章和公告的正文、评论、商品说明。',
  gallery: {
    title: '示例',
    intro: '可以用 `tools` 限定工具。在限定了工具的输入框里，即使粘贴，被去掉的格式也不会带进来。',
    items: {
      basic: '全部工具',
      compact: '限定工具（用于评论）',
      disabled: '不可用',
    },
    samples: {
      placeholder: '填写正文',
      commentPlaceholder: '填写评论',
      disabledValue: '<p>已发布的文章，<strong>不能在这里修改</strong>。</p>',
    },
  },
  page: {
    title: '在表单中',
    intro: '放在 `Modal.Field` 里时，标签会成为输入框的名称，说明和错误也会关联起来。把 `onValueChange` 收到的 HTML 原样保存，显示时交给 `RichTextContent`。',
    exampleTitle: '公告正文',
    exampleDescription: '写下的内容会原样出现在下方的显示和值里。从别的页面复制文字粘贴进来时，颜色和字号会被去掉，只保留标题和项目符号列表。',
  },
  formats: {
    title: '工具与值的元素',
    intro: '值里的元素，只有下表所列的，以及段落（`p`）、列表项（`li`）、换行（`br`）、行内代码（`code`）。除了链接的 `href` 之外，不带任何属性。',
    tableCaption: '工具与写入值的元素',
    head: { tool: 'tools 的名称', element: '值的元素', note: '补充说明' },
    notes: {
      bold: '以 `b` 传入时也统一为 `strong`',
      italic: '以 `i` 传入时也统一为 `em`',
      underline: '',
      strike: '`strike` 和 `del` 也统一为 `s`',
      link: '链接地址只接受 http、https、mailto、tel，以及以 `/` 或 `#` 开头的地址。不带 `target` 等属性',
      heading: '`h1` 统一为 `h2`（避免与页面的标题重复）',
      subheading: '`h4`〜`h6` 统一为 `h3`',
      bulletList: '',
      numberList: '',
      quote: '里面是段落',
      codeBlock: '里面只有文字和换行',
    },
  },
  content: {
    title: '显示与服务器端的检查',
    body: [
      '保存的 HTML 交给 `RichTextContent`。它不直接注入 HTML，而是只把规定的元素组装成 React 元素，所以即使内容在保存之后被改写，script 和事件属性也不会被渲染出来。',
      '服务器收到的值，在保存之前要经过 `sanitizeRichText`。没有经过输入框而直接提交的值，也会整理成同样的形式。这个函数不使用 DOM，所以在服务器上也能直接运行。传入 `tools` 时，只保留与输入框相同的格式。',
      '显示的文字在文节边界处换行。代码里的内容按写下的原样输出。',
    ],
  },
  keys: {
    title: '键盘操作',
    tableCaption: 'RichTextEditor 的键盘操作',
    head: { key: '按键', action: '动作' },
    rows: [
      { key: 'Ctrl / ⌘ + B、I、U', action: '粗体、斜体、下划线（仅限工具中有的）' },
      { key: 'Ctrl / ⌘ + K', action: '打开链接的窗口。光标在链接内时，里面已填入当前的链接地址' },
      { key: 'Ctrl / ⌘ + Z', action: '撤销' },
      { key: 'Ctrl / ⌘ + Shift + Z、Ctrl + Y', action: '重做' },
      { key: 'Enter', action: '新建段落或下一个列表项。在空的列表项、引用中的空段落、代码末尾的空行上，则回到段落' },
      { key: 'Shift + Enter', action: '不分段，只换行' },
      { key: 'Backspace', action: '在标题、列表项、引用、代码的开头，把该行变回段落' },
      { key: 'Tab', action: '移到下一个部件。不会把焦点困在输入框里' },
      { key: 'Shift + Tab', action: '移到工具栏。用 ← → 选择工具，用 Home / End 移到两端' },
      { key: 'Esc', action: '只关闭链接的窗口，回到输入框。外层的模态框不关闭' },
    ],
  },
  behavior: {
    title: '值、粘贴与撤销',
    body: [
      '`onValueChange` 收到的是整理成只含规定元素的 HTML。一个字符都没有时是空字符串，所以必填的检查只需看是否为空。',
      '粘贴的 HTML 在进入输入框之前，会经过同一个函数。颜色、字号、script、图片会被去掉，只保留标题、项目符号列表这样的结构。粘贴到代码里时，则作为文字插入。',
      '“撤销”由输入框自己记录。连续输入的文字合并为一次，用工具做的修改和粘贴则各算一次。',
      '日语、中文等输入法组字期间，不会改写输入框的内容。确认组字的 Enter 也不会让该行回到段落。',
      '没有用来制作图片、表格、嵌套的项目符号列表的工具，也没有拖动操作。传入的值里已有的嵌套的项目符号列表，会原样保留。',
    ],
  },
  a11yCaption: '富文本满足的规范',
} satisfies typeof ja;
