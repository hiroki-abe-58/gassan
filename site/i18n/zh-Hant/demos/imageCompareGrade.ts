import type ja from '../../ja/demos/imageCompareGrade';

export default {
  label: '調色前後',
  beforeAlt: '調色前的圖片。整體顏色黯淡',
  afterAlt: '調色後的圖片。顏色變得鮮豔',
  beforeTag: '調色前',
  afterTag: '調色後',
  comments: {
    tags: '標籤的文字可以用 label 變更（預設為「前」「後」）',
    start: '分隔線的初始位置（「前」圖片顯示的比例）',
  },
} satisfies typeof ja;
