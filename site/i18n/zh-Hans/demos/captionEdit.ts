import type ja from '../../ja/demos/captionEdit';

export default {
  label: '示例字幕',
  position: '播放位置',
  seconds: '秒',
  file: 'captions.vtt',
  lines: ['大家好。这里是 gassan 的介绍。', '字幕是一行行带有时间和文字的内容。', '在这个列表里，可以修改时间和文字。'],
  comments: {
    position: '示例里没有视频，所以用滑块移动播放位置。实际使用时，传入视频的 currentTime',
    change: '更改后的数组会传回来。组件不持有数值',
    current: '当前的播放位置。在这个时间显示的行会带上标记，“添加字幕”会在这个位置创建行',
    seek: '行上的“跳到此处”。传回的是行的开始时间，把它设给视频的 currentTime',
    file: '转成 WebVTT。做成 Blob 再创建 URL，就能传给 VideoPlayer 的 tracks',
  },
} satisfies typeof ja;
