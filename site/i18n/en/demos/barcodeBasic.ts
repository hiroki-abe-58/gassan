import type ja from '../../ja/demos/barcodeBasic';

export default {
  format: 'Barcode format',
  ean13: 'EAN-13',
  ean8: 'EAN-8',
  code128: 'Code 128',
  value: 'Value to turn into a barcode',
  valueHelp: 'The image changes as you type. EAN takes digits only, and the last digit is the check digit.',
  label: 'Product barcode',
  invalid: 'This value cannot be turned into a barcode of this format (the number of digits or the check digit does not match).',
  comments: {
    label: 'Name the barcode by what it is for (screen readers announce the name)',
    invalid: 'When the value cannot be turned into a barcode, nothing is drawn. Check first, and say so',
  },
} satisfies typeof ja;
