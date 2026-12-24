import type ja from '../../ja/demos/imageHistogramBasic';

export default {
  alt: '用來查看亮度分布的圖片。波浪般的圖樣',
  channels: '顯示的分布',
  luma: '明度',
  rgb: '紅、綠、藍',
  histogram: '直方圖',
  adjust: '亮度與對比',
  comments: {
    read: '以套用編輯後的圖片來計數',
    data: '計數完成之前是 null（會顯示空的方框）',
    controls: '限縮要顯示的滑桿',
  },
} satisfies typeof ja;
