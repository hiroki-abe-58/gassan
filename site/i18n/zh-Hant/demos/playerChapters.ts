import type ja from '../../ja/demos/playerChapters';

export default {
  label: '有章節的範例影片',
  chapters: '章節',
  titles: ['前言（0:00）', '用法（0:05）', '總結（0:10）'],
  comments: {
    starts: '章節的開始位置（秒）',
    state: '以 onTimeUpdate 接收播放位置，決定目前的章節',
    seek: '直接操作 video 元素，控制列的滑桿與時間會隨元素的事件跟著改變',
  },
} satisfies typeof ja;
