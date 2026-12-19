import type ja from '../../ja/demos/playerVideo';

export default {
  label: '带字幕的示例视频',
  comments: {
    sources: '列出不同格式的候选，浏览器会选择第一个能播放的',
    tracks: '字幕用 WebVTT，有 2 条以上时，控制栏的按钮会变成选择语言的菜单',
  },
} satisfies typeof ja;
