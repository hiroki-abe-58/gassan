import type ja from '../../ja/demos/playerVideo';

export default {
  label: '附字幕的範例影片',
  comments: {
    sources: '列出不同格式的候選來源，瀏覽器會選擇第一個能播放的',
    tracks: '字幕使用 WebVTT，有 2 軌以上時，控制列的按鈕會變成選擇語言的選單',
  },
} satisfies typeof ja;
