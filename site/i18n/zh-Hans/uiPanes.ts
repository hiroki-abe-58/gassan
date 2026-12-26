import type ja from '../ja/uiPanes';

export default {
  lead: '搭建界面的基础组件。把操作归拢成一排的工具栏、可以拖动调整大小的拆分窗格、放在窄屏底部的导航、几千条也能流畅滚动的列表。不只是管理后台，文件整理、编辑器、手机应用这类占满整个屏幕的应用，也以它们为骨架。',
  toolbar: {
    title: '工具栏',
    intro: 'Toolbar 把里面的操作合并成一个 Tab 键的停留点。即使有 10 个操作，按一次 Tab 就能通过，在里面用方向键移动。里面可以放 Button、IconButton、Menu、Select 等任何组件，不需要用专用的组件包裹。',
    exampleTitle: '格式工具栏',
    exampleDescription: '按 Tab 进入，用 ←→ 移动，按 Home / End 跳到两端。不可用的操作会被跳过，例如没有可撤销内容时的“撤销”。',
    keysCaption: '工具栏的键盘操作',
    head: { key: '按键', action: '动作' },
    rows: [
      { key: 'Tab', action: '进入、离开工具栏（只停在上次获得焦点的那一个操作上）' },
      { key: '← →', action: '移到上一个、下一个操作。到达一端后绕回另一端（纵向工具栏用 ↑ ↓）' },
      { key: 'Home / End', action: '移到第一个、最后一个操作' },
    ],
    notes: [
      '在文本输入框、单选按钮、滑块这类自己要用方向键的操作上，工具栏不会抢走方向键。要放的话只放一个，并放在最后。',
      '想要说明不可用原因的操作，不用 disabled，而用 aria-disabled。焦点可以停在上面，所以能读到原因。',
      '带有按下状态的按钮要加上 aria-pressed。在工具栏里，还会用底色和文字颜色来标示。',
    ],
  },
  split: {
    title: '拆分窗格',
    intro: 'SplitPane 并排放置 2 个窗格，用中间的分隔条调整其中一个的大小。只有一个窗格（primary）有自己的大小，另一个填满剩余空间。加上 collapsible 后可以折叠。',
    exampleTitle: '文件夹、正文、详情',
    exampleDescription: '左右的分隔条调整文件夹的宽度，上下的分隔条调整详情的高度。把焦点移到分隔条上，也可以用方向键移动。',
    keysCaption: '分隔条的键盘操作',
    head: { key: '按键', action: '动作' },
    rows: [
      { key: '← →（上下排列时为 ↑ ↓）', action: '每次移动 step（默认 16px）' },
      { key: 'Home / End', action: '移到下限（min）、上限（max）' },
      { key: 'Enter', action: '设置了 collapsible 时，折叠或恢复原来的大小' },
    ],
    notes: [
      '窗格只裁剪内容，不会滚动。溢出的内容，要在窗格里放一个 ScrollArea 来滚动（直接放在窗格下，就会撑满窗格的高度）。',
      '要记住大小，就用 onSizeChange 接收并保存，下次打开时传给 defaultSize。',
      '可拖动的宽度是线两侧各 4px（手指操作时为 12px）。线本身保持 1px，指针移到可拖动的范围内时变成强调色。',
      '要分成 3 个以上时，在窗格里再放一个 SplitPane。',
    ],
  },
  bottomNav: {
    title: '底部导航',
    intro: 'BottomNav 是窄屏应用中用来在主要界面之间切换的导航。项目控制在 3〜5 个，图标下方始终显示名称。宽屏上最好交给侧边的导航（AppShell），只在窄屏上显示。',
    exampleTitle: '手机应用',
    exampleDescription: '打开“通知”后，数字徽标就会消失。徽标只是装饰，读屏时会附在名称后面，读作“通知 3 条未读”。',
    notes: [
      '传入 href 的项目是链接，不传的项目是按钮。两者在按下时都会调用 onSelect。',
      '加上 fixed 后会固定在屏幕底端，并让出设备底部的安全区域。正文下方要留出与导航等高的空白。',
      '项目达到 6 个以上时，开发时会给出警告（在宽 320px 的屏幕上名称放不下，容易按错）。',
    ],
  },
  virtualList: {
    title: '长列表',
    intro: 'VirtualList 只把滚动区域中看得见的项目及其前后几项放进 DOM。即使有 1 万条，绘制的也只有十几条，滚动交给浏览器（滚动条与 ScrollArea 相同）。项目的高度要事先确定。',
    exampleTitle: '1 万条订单',
    exampleDescription: '无论怎么滚动，放进 DOM 的都只有看得见的十几行。上方的按钮通过 scrollToIndex 滚动到能看见对应项目的位置。',
    notes: [
      '项目带有总数和位置（aria-setsize / aria-posinset）。即使有未绘制的项目，也能读出“共 10000 条中的第 42 条”。',
      '如果每个项目的高度不同，就给 itemSize 传入函数。把 columns 设为 2 以上会变成网格（照片列表等）。',
      '每当可见范围变化时，都会调用 onRangeChange。可以用来在接近最后一项时加载后续内容。',
      '不要用于有行有列的表格。需要选择行或排序的列表，请使用 DataTable 和分页。',
    ],
  },
  choose: {
    title: '如何选择',
    tableCaption: '如何选择基础组件',
    head: { part: '组件', when: '使用场景' },
    rows: [
      { part: 'Toolbar', when: '针对同一对象的操作有 3 个以上并排的地方（格式、切换显示方式、对选中行的操作）' },
      { part: 'SplitPane', when: '像列表与内容、画布与属性那样，要同时查看 2 个窗格，并由用户决定比例的地方' },
      { part: 'BottomNav', when: '窄屏上，主要界面有 3〜5 个的地方' },
      { part: 'VirtualList', when: '想不分页、连续展示超过几百条的列表的地方（日志、历史记录、照片）' },
    ],
  },
  codeCaption: '用法',
  code: "import { BottomNav, IconButton, ScrollArea, SplitPane, Toolbar, ToolbarGroup, VirtualList } from '@genelab/gassan';\n\n// 工具栏（里面放什么操作都可以）\n<Toolbar label=\"格式\">\n  <ToolbarGroup label=\"文字\">\n    <IconButton label=\"粗体\" aria-pressed={bold} onClick={toggleBold}>\n      <BoldIcon />\n    </IconButton>\n    <IconButton label=\"斜体\" aria-pressed={italic} onClick={toggleItalic}>\n      <ItalicIcon />\n    </IconButton>\n  </ToolbarGroup>\n</Toolbar>\n\n// 拆分窗格（高度加在容器上）\n<div style={{ blockSize: 480 }}>\n  <SplitPane\n    label=\"文件夹\"\n    defaultSize={240}\n    collapsible\n    start={\n      <ScrollArea label=\"文件夹\">\n        <FolderTree />\n      </ScrollArea>\n    }\n    end={<Messages />}\n  />\n</div>\n\n// 底部导航\n<BottomNav label=\"主导航\" items={items} current={screen} onSelect={setScreen} fixed />\n\n// 长列表\n<VirtualList\n  label=\"订单记录\"\n  count={orders.length}\n  itemSize={44}\n  height={400}\n  renderItem={(index) => <OrderRow order={orders[index]} />}\n/>",
  a11yCaption: '基础组件的行为',
} satisfies typeof ja;
