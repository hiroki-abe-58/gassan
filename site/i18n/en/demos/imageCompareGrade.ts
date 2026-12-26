import type ja from '../../ja/demos/imageCompareGrade';

export default {
  label: 'Before and after color grading',
  beforeAlt: 'The image before color grading. It looks dull overall',
  afterAlt: 'The image after color grading. The colors are vivid',
  beforeTag: 'Before grading',
  afterTag: 'After grading',
  comments: {
    tags: 'The text of the tags can be changed with label (the defaults are “Before” and “After”)',
    start: 'Where the divider starts (the share of the before image that is showing)',
  },
} satisfies typeof ja;
