import type ja from '../../ja/demos/barcodeBasic';

export default {
  format: '条形码的种类',
  ean13: 'EAN-13',
  ean8: 'EAN-8',
  code128: 'Code 128',
  value: '要变成条形码的值',
  valueHelp: '每次输入，图片都会改变。EAN 只能是数字，最后 1 位是校验位。',
  label: '商品的条形码',
  invalid: '这个值无法变成这种条形码（位数或校验位不对）。',
  comments: {
    label: '把是什么的条形码写成名称（会被朗读）',
    invalid: '值无法变成条形码时，什么也不绘制。要先检查，并给出提示',
  },
} satisfies typeof ja;
