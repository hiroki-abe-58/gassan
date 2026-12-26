import type ja from '../../ja/demos/signatureBasic';

export default {
  label: '签收签名',
  save: '保存签名',
  saved: '保存的图片（SVG）：',
  savedAlt: '保存的签名',
  comments: {
    label: '把是什么的签名写成名称（会被朗读）',
    save: '值是线条的数组。保存时，变成 SVG 的字符串（在服务器上也能用同一个函数）',
  },
} satisfies typeof ja;
