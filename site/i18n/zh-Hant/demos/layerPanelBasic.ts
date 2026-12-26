import type ja from '../../ja/demos/layerPanelBasic';

export default {
  label: '圖層',
  flatAlt: '圖層疊合後的圖片',
  names: {
    waves: '波浪圖樣',
    swirl: '漩渦圖樣',
    base: '背景',
  },
  comments: {
    layers: '第一個是最前面的圖層。也可以用加上自訂值（這裡是要疊合的圖片 source）的型別',
    flatten: '把顯示中的圖層從最後面依序疊合，合成 1 張圖片',
    change: '接收變更後的排列（從第 2 個引數可以知道變更了什麼）',
  },
} satisfies typeof ja;
