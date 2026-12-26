import type ja from '../../ja/demos/imageAdjustBasic';

export default {
  alt: '要調整色彩的圖片。漩渦狀的圖樣',
  label: '色彩調整',
  render: '調整並匯出',
  resultAlt: '調整色彩後的圖片',
  comments: {
    preview: '不必重新產生像素，就能即時顯示',
    value: '每個項目都以 0 表示「不變更」',
    render: '傳入相同的值，就會照看到的樣子匯出',
  },
} satisfies typeof ja;
