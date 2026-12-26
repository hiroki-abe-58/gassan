import type ja from '../../ja/demos/signatureBasic';

export default {
  label: 'Signature on delivery',
  save: 'Save signature',
  saved: 'Saved image (SVG):',
  savedAlt: 'Saved signature',
  comments: {
    label: 'Name the pad by what the signature is for (screen readers announce the name)',
    save: 'The value is a list of strokes. On save, turn it into an SVG string (the same function works on a server too)',
  },
} satisfies typeof ja;
