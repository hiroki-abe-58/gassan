import type ja from '../../ja/demos/toolbarEditor';

export default {
  label: '格式',
  history: '历史记录',
  undo: '撤销',
  redo: '重做',
  text: '文字',
  bold: '粗体',
  italic: '斜体',
  underline: '下划线',
  align: '对齐',
  alignLeft: '左对齐',
  alignCenter: '居中对齐',
  alignRight: '右对齐',
  share: '共享',
  sample: '按 Tab 只会在工具栏上停一次。里面的操作之间，用方向键移动。',
  comments: {
    disabled: '不可用的操作（disabled）会被方向键跳过',
    pressed: '按下状态用 aria-pressed 传达（底色由 Toolbar 添加）',
    end: '从 align="end" 的分组开始，后面的都靠向末端一侧',
  },
} satisfies typeof ja;
