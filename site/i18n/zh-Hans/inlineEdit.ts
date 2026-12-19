import type ja from '../ja/inlineEdit';

export default {
  lead: 'InlineEdit 是用来就地修改标题或名称的部件。平时显示为文字，按下后原处变成输入框。不用跳到设置页面就能修改，所以适合用在列表页和详情页的标题上。',
  gallery: {
    title: '示例',
    intro: '显示状态是一个并排着文字和铅笔图标的按钮。文字的大小和粗细继承自周围，所以也能放在标题里。',
    items: {
      basic: '单行',
      empty: '空（未设置）',
      multiline: '多行',
      readOnly: '只读',
    },
    samples: {
      label: '页面标题',
      value: '季度计划',
      noteLabel: '备注',
      note: '下周例会之前核对数字。\n由销售和财务负责。',
    },
  },
  page: {
    title: '在页面中',
    intro: '保存由使用方在 `onSave` 中进行。返回失败的消息时，会显示在输入框下方，并保留已输入的文字，可以继续编辑。',
    exampleTitle: '项目详情',
    exampleDescription: '把名称清空后保存，会出现错误。概要可以写多行。负责人为只读。',
  },
  keys: {
    title: '键盘操作',
    tableCaption: 'InlineEdit 的键盘操作',
    head: { key: '按键', action: '动作' },
    rows: [
      { key: 'Enter / Space', action: '从显示状态的按钮进入编辑（全选内容）' },
      { key: 'Enter', action: '保存并回到显示状态（输入法组字中不保存）。在多行输入框中为换行' },
      { key: 'Ctrl / ⌘ + Enter', action: '在多行输入框中，保存并回到显示状态' },
      { key: 'Esc', action: '放弃编辑，回到显示状态。已输入的文字会丢弃。外层的模态框不关闭' },
      { key: 'Tab', action: '移到“保存”“取消”按钮。只是离开输入框的话，既不保存也不放弃' },
    ],
  },
  behavior: {
    title: '保存与焦点',
    body: [
      '进入编辑时焦点移到输入框，退出时移到显示状态的按钮。只用键盘操作，也不会找不到当前所在的位置。',
      '值没有变化时，不调用 `onSave` 直接关闭。保存期间输入框变为只读，不会重复提交。',
      '没有做成离开输入框就保存。否则只要按错了，或者只是去看一眼别的输入框，改动就会在没察觉的情况下被保存。',
    ],
  },
  a11yCaption: '就地编辑满足的规范',
} satisfies typeof ja;
