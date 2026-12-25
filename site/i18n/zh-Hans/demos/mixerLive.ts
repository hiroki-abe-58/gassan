import type ja from '../../ja/demos/mixerLive';

export default {
  label: '示例混音器',
  channels: { bass: '贝斯', pad: '铺底', bell: '铃音', master: '总输出' },
  play: '播放声音',
  stop: '停止',
  note: '按下“播放声音”后，会播放 3 个音高不同的声音。请注意音量。播放之前，也可以操作手柄和按钮。',
  comments: {
    master: '总输出的音量。不传入声像和独奏，所以不会出现这些操作，也不会因其他通道的独奏而停止发声',
    sides: '总输出的电平表是左右 2 条。分成左右，分别测量各自的振幅',
    chain: '声音 → 音量（gain）→ 左右（pan）→ 测量处（meter）→ 总输出',
    apply: '每当值改变，就应用到声音上。mixerGain 返回考虑了静音和独奏之后的音量',
    meter: '发声期间，每次绘制时读取当前的振幅（0〜1）',
    shown: '加上名称和当前的振幅后传入。传入了振幅的通道会出现电平表',
    change: '更改后的数组会传回来。组件不持有数值',
  },
} satisfies typeof ja;
