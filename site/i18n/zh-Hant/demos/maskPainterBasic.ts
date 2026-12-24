import type ja from '../../ja/demos/maskPainterBasic';

export default {
  label: '重繪的範圍',
  alt: '用來塗抹遮罩的圖片。圓形與線條的圖樣',
  render: '匯出遮罩',
  resultAlt: '匯出的遮罩。塗抹的部分是白色，其餘是黑色',
  comments: {
    value: '筆畫以相對於圖片的比例（0〜1）保存。粗細也是相對於圖片寬度的比例',
    render: '依圖片的像素數匯出（塗抹的部分是白色，其餘是黑色）',
  },
} satisfies typeof ja;
