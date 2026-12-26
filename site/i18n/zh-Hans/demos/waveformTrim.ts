import type ja from '../../ja/demos/waveformTrim';

export default {
  label: '第 12 期的音频',
  play: '播放选区',
  stop: '停止',
  comments: {
    read: '读取音频，生成 240 个峰值。峰值也可以在服务器上生成后传入',
    scale: '除以最大的峰值，让波形撑满绘制区域（因为这段录音比较安静）',
    follow: '播放期间，每次绘制时都读取位置（timeupdate 每秒只有几次，位置线会跳动）。到选区终点时停止',
    peaks: '读取完成之前，传入空数组和时长 0。只显示一条平线，不显示操作',
    seek: '按下波形、拖动、用方向键移动时，会传来对应的秒数。据此对齐音频的位置',
  },
} satisfies typeof ja;
