import type ja from '../../ja/demos/qrCodeBasic';

export default {
  value: 'String to turn into a QR code',
  valueHelp: 'The image changes as you type. The longer the string, the finer the cells.',
  level: 'Error correction level',
  label: 'QR code for the train ticket',
  copy: 'Copy the train ticket URL',
  comments: {
    level: 'A stronger level survives more dirt and damage, but the cells get finer',
    label: 'Name the QR code by what it is for (screen readers announce the name)',
    text: 'Show the same content as text too, for people who cannot scan the code',
  },
} satisfies typeof ja;
