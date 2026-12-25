import type ja from '../ja/uiMediaEdit';

export default {
  lead: '用于音频和视频编辑界面的组件。波形，以及选区的选择。组件不播放声音，只是接收峰值数组和时间来绘制，并通知移动后的位置和选区。播放、截取、保存，都由使用方来做。',
  waveform: {
    title: '波形',
    intro: '`Waveform` 用柱条绘制音频的峰值（`peaks`），并在上面叠加播放位置和选区。传入 `onSeek` 后，整个波形会成为播放位置的滑块；传入 `selection`、`defaultSelection`、`onSelectionChange` 中的任意一个后，会出现选区的 2 个手柄。',
    exampleTitle: '选择选区并播放',
    exampleDescription: '按下波形，播放位置就会移到那里。用两端的手柄改变选区，再用“播放选区”只播放这中间的部分。',
    notes: [
      '播放位置（`currentTime`）由使用方传入。`audio` 元素的 `timeupdate` 每秒只触发几次，所以想让位置线平滑移动的话，只在播放期间用 `requestAnimationFrame` 读取位置。',
      '不传入 `onSeek`、只传入 `currentTime` 时，只显示位置（不能移动）。播放位置和选区都不能移动时，整体是一张图（`role="img"`）。',
      '波形下方的时间（“0:03.0 – 0:09.0”）只是给眼睛看的。在读屏中，由手柄说出自己的时间（“选区起点，3 秒”）。',
      '起点的手柄不会越过终点，终点的手柄也不会移到起点之前。2 个手柄重叠在同一位置时，在前半段抓住的是终点的手柄，在后半段抓住的是起点的手柄（即使在两端重叠，也能抓住还能移动的那一个）。',
      '步长（`step`）默认是 0.1 秒。传入整数时，时间显示中的小数会消失。要对齐视频的帧时，传入 1 帧的秒数（每秒 30 帧的话是 `1 / 30`）。',
      '峰值的数量不必与显示的宽度一致（会把格子拉伸到绘制区域的宽度来绘制）。大致以 200〜1000 个为宜。',
      '高度是 `--g-waveform-block-size`（默认 6rem）。时间的方向不遵循文字的方向，所以在从右向左书写的语言中，左边也是起点。',
    ],
  },
  peaks: {
    title: '生成峰值',
    intro: '`readAudioPeaks` 接收音频文件（`Blob`）或其内容（`ArrayBuffer`），返回峰值数组和时长。它把整体分成 `count` 段（默认 512），每一段取所有声道中最大的振幅。',
    notes: [
      '解码音频的是浏览器（Web Audio）。解码后的音频会以未压缩的形式整个载入内存（44.1 kHz 立体声 1 小时，大约 1.3 GB）。较长音频的峰值，要在服务器上生成，只传递数值数组。',
      '不对大小做归一化。安静的录音，会照原样显示为低矮的峰值。想让它撑满绘制区域时，先把全体除以最大的峰值，再传入。',
      '遇到浏览器无法解码的格式或损坏的文件时，会 reject。等待期间和失败时如何呈现，由使用方决定。',
    ],
  },
  keys: {
    title: '键盘',
    intro: '播放位置，以及选区的 2 个手柄，都是浏览器的滑块。按 Tab 会按“播放位置 → 选区起点 → 选区终点”的顺序移动。',
    tableCaption: '波形的键盘操作',
    head: { key: '按键', action: '动作' },
    rows: [
      { key: '← / →', action: '后退 / 前进 1 个步长（↓ / ↑ 也一样）' },
      { key: 'Page Down / Page Up', action: '大幅后退 / 前进（幅度由浏览器决定）' },
      { key: 'Home / End', action: '移到开头 / 结尾（选区的手柄不会越过另一个手柄）' },
    ],
  },
  choose: {
    title: '如何选择',
    tableCaption: '如何选择处理时间和范围的组件',
    head: { part: '组件', when: '使用场景' },
    rows: [
      { part: 'Waveform', when: '一边看声音的形状，一边寻找位置、截取选区的地方（音频编辑、核对文字稿、剪辑片段）' },
      { part: 'AudioPlayer', when: '只是听音频的地方（播放、音量、速度，一应俱全）' },
      { part: 'RangeSlider', when: '不需要声音的形状、选择数值范围的地方（价格、年龄）' },
    ],
  },
  codeCaption: '用法',
  code: `import { Waveform, readAudioPeaks } from '@genelab/gassan';

const { peaks, duration } = await readAudioPeaks(file); // file 是所选的音频文件

<Waveform
  label="采访的音频"
  peaks={peaks}
  duration={duration}
  currentTime={time}
  onSeek={(next) => { audio.currentTime = next; setTime(next); }}
  selection={selection} // [起点, 终点]（秒）
  onSelectionChange={setSelection}
/>`,
  a11yCaption: '波形的行为',
} satisfies typeof ja;
