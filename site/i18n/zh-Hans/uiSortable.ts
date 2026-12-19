import type ja from '../ja/uiSortable';

export default {
  lead: '由用户决定顺序的界面所用的组件。用来调整步骤或设置顺序的列表，以及在列之间移动工作的看板。两者都不只能按住拖动，还能通过菜单和键盘完成同样的移动。',
  sortable: {
    title: '可调整顺序的列表',
    intro: 'SortableList 在每个项目前面放一个“把手”。按住把手拖动时，项目的副本会跟着指针，原来的项目则先移到将要放下的位置。松开后，onReorder 会传出移动后的顺序。顺序由使用方持有。',
    exampleTitle: '发布前的步骤',
    exampleDescription: '按住把手上下拖动。按下把手，会打开“前移一位、后移一位、移到最前、移到最后”的菜单。',
    horizontalTitle: '横向排列',
    horizontalDescription: '用 orientation="horizontal" 排成一行。用在决定表格列的顺序、标签页的顺序这类地方。',
    keysCaption: '把手的操作',
    head: { key: '操作', action: '动作' },
    rows: [
      { key: '按住拖动', action: '项目移到将要放下的位置。松开即确定，按 Esc 取消' },
      { key: 'Enter / Space、按下', action: '打开选择移动目标的菜单' },
      { key: 'Alt + ↑ ↓（横向列表为 ← →）', action: '每次移动一位' },
    ],
    notes: [
      '为了让无法做拖动动作的人也能调整顺序，菜单和按键始终可用（WCAG 2.5.7）。不要隐藏把手，做成“只能拖动”。',
      '每次移动后，都会播报名称和新的位置，例如：已将“发布”移到 5 项中的第 2 位。itemLabel 要传入能区分各个项目的名称。',
      '拖动时靠近容器的边缘，容器就会滚动。列表再长，也能一边滚动一边决定放下的位置。',
      '横向列表不换行。不能用来调整折成多行的网格的顺序。',
    ],
  },
  kanban: {
    title: '看板',
    intro: 'KanbanBoard 把列横向排开，让卡片在列内和列之间移动。移动方式与可调整顺序的列表相同，只是把手的菜单里多了“移到其他列”的项目。移动后，onMove 会传出移动后的列。',
    exampleTitle: '开发看板',
    exampleDescription: '按住卡片的把手，拖到其他列。空的列也能放。列放不下时，可以横向滚动看板。',
    keysCaption: '卡片把手的操作',
    head: { key: '操作', action: '动作' },
    rows: [
      { key: '按住拖动', action: '在列内移动，或移到其他列。卡片悬在上方的那一列，边框颜色会改变' },
      { key: 'Enter / Space、按下', action: '打开菜单，其中有列内的移动和“移到…”（移到其他列的最前）' },
      { key: 'Alt + ↑ ↓', action: '在列内每次移动一位' },
      { key: 'Alt + ← →', action: '移到相邻列的相同位置（没有该位置时移到最后）' },
    ],
    notes: [
      '卡片的内容可以用 renderItem 自由绘制。打开卡片的操作，要以链接或按钮的形式放在内容里（不要让整张卡片都能按下，否则会和把手混淆）。',
      '要在列的下方放“添加卡片”这样的操作，就传入 columnFooter。',
      '列的计数方式、数量上限之类的规则，组件本身不持有。由使用方查看 onMove 收到的结果，决定是否接受（不改变 columns 的话，卡片会回到原处）。',
    ],
  },
  choose: {
    title: '如何选择',
    tableCaption: '如何选择调整顺序的组件',
    head: { part: '组件', when: '使用场景' },
    rows: [
      { part: 'SortableList', when: '决定单个序列的顺序的地方（步骤、优先顺序、表格的列、显示在首页的项目）' },
      { part: 'KanbanBoard', when: '在按状态划分的列之间移动工作或事项的地方（任务、招聘筛选、商机阶段）' },
      { part: 'DataTable 的排序', when: '只是按值的大小重新排列的地方（顺序不由用户决定）' },
    ],
  },
  codeCaption: '用法',
  code: "import { KanbanBoard, SortableList } from '@genelab/gassan';\n\n// 可调整顺序的列表（顺序由使用方持有）\n<SortableList\n  label=\"发布前的步骤\"\n  items={steps}\n  itemKey={(step) => step.id}\n  itemLabel={(step) => step.title}\n  renderItem={(step) => <StepRow step={step} />}\n  onReorder={(next) => setSteps(next)}\n/>\n\n// 看板\n<KanbanBoard\n  label=\"开发看板\"\n  columns={columns} // [{ id: 'todo', label: '未开始', items: [...] }, ...]\n  itemKey={(task) => task.id}\n  itemLabel={(task) => task.title}\n  renderItem={(task) => <TaskCard task={task} />}\n  onMove={(next, move) => {\n    setColumns(next);\n    save(move); // { id, from: { column, index }, to: { column, index } }\n  }}\n/>",
  a11yCaption: '调整顺序的行为',
} satisfies typeof ja;
