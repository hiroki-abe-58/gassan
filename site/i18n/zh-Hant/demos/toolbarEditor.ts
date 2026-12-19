import type ja from '../../ja/demos/toolbarEditor';

export default {
  label: '格式',
  history: '歷史紀錄',
  undo: '復原',
  redo: '重做',
  text: '文字',
  bold: '粗體',
  italic: '斜體',
  underline: '底線',
  align: '對齊',
  alignLeft: '靠左對齊',
  alignCenter: '置中對齊',
  alignRight: '靠右對齊',
  share: '分享',
  sample: 'Tab 鍵只會在工具列上停留一次。工具列中的操作之間，以方向鍵移動。',
  comments: {
    disabled: '無法使用的操作（disabled），方向鍵會跳過',
    pressed: '按下的狀態以 aria-pressed 傳達（底色由 Toolbar 加上）',
    end: '從 align="end" 的群組開始，之後的都靠向結尾側',
  },
} satisfies typeof ja;
