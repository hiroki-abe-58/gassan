import type ja from '../../ja/demos/imageCompareGrade';

export default {
  label: '调色前后',
  beforeAlt: '调色前的图片。整体显得灰暗',
  afterAlt: '调色后的图片。色彩变得鲜艳',
  beforeTag: '调色前',
  afterTag: '调色后',
  comments: {
    tags: '标签的文字可以用 label 更改（默认是“前”“后”）',
    start: '分隔线的初始位置（“前”的图片显示的比例）',
  },
} satisfies typeof ja;
