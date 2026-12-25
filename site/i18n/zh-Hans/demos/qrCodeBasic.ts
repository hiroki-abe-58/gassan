import type ja from '../../ja/demos/qrCodeBasic';

export default {
  value: '要变成二维码的字符串',
  valueHelp: '每次输入，图片都会改变。字符串越长，模块越细。',
  level: '纠错的强度',
  label: '车票的二维码',
  copy: '复制车票的 URL',
  comments: {
    level: '越强越耐污损和缺失，但模块会变细',
    label: '把是什么的二维码写成名称（会被朗读）',
    text: '为了无法扫码的人，同样的内容也用文字给出',
  },
} satisfies typeof ja;
