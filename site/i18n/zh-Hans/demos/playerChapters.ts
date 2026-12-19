import type ja from '../../ja/demos/playerChapters';

export default {
  label: '带章节的示例视频',
  chapters: '章节',
  titles: ['简介（0:00）', '用法（0:05）', '总结（0:10）'],
  comments: {
    starts: '章节的开始位置（秒）',
    state: '用 onTimeUpdate 接收播放位置，确定当前的章节',
    seek: '直接操作 video 元素，控制栏的滑块和时间会随元素的事件跟着变',
  },
} satisfies typeof ja;
