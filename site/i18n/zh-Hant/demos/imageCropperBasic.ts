import type ja from '../../ja/demos/imageCropperBasic';

export default {
  aspect: '長寬比',
  free: '自由',
  label: '裁切照片',
  alt: '裁切前的圖片。漩渦狀的圖樣',
  render: '裁切並匯出',
  resultAlt: '裁切後的圖片',
  comments: {
    aspect: '寬 ÷ 高。傳入後，會固定裁切框的長寬比',
    value: '值是相對於旋轉、翻轉後圖片的比例（0〜1），以及旋轉與翻轉',
    render: '以 Canvas 2D 裁切，並回傳 Blob。長邊最多 640 像素',
  },
} satisfies typeof ja;
