import type ja from '../ja/uiMediaEdit';

export default {
  lead: '用于音频和视频编辑界面的组件。波形和选区的选择、多轨道的时间轴和标记、混音器和电平表、字幕编辑。组件既不播放声音，也不播放画面，只是接收时间、排列和数值来绘制，并通知移动后的结果。播放、截取、保存，都由使用方来做。',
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
  timeline: {
    title: '时间轴',
    intro: '`MediaTimeline` 是在多条轨道上排列片段的编辑区域。抓住片段移动、移到别的轨道、拖动两端改变时长、在播放位置分割、放大和缩小、移动播放位置，这些它都具备。组件不会改写 `tracks`。移动后的结果通过 `onClipChange` 通知，分割的位置通过 `onClipSplit` 通知，由使用方重新放置。',
    exampleTitle: '移动片段，再切开',
    exampleDescription: '拖动片段时，放置的位置会以虚线框显示。选中后，两端会出现手柄，可以改变时长。按下刻度带，播放位置就会移到那里；再用“在播放位置分割”，把选中的片段在那里分成 2 段。',
    notes: [
      '能做什么，取决于传入了什么。传入 `onSelect`，片段会成为按钮；传入 `onClipChange`，就能移动；传入 `onClipSplit`，会出现分割的按钮；传入 `onSeek`，刻度带会成为播放位置的滑块。一个都不传入时，只用于展示。',
      '同一轨道上的片段不会重叠。拖到的位置已被占用时，会靠到最近的空位。哪里都没有能放下的空位的轨道，片段不会移过去。',
      '不只依赖拖动操作。用按键也能移动，但要对准精细的值比较费事，所以由使用方附上用数值修改所选片段的起点和时长的输入框（如上面的示例）。传入 `onClipChange` 而不传入 `onSelect` 时，开发时会给出警告。',
      '两端的手柄在拖动期间只改变外观，松开时只通知 1 次（`kind` 是 `start` 或 `end`）。它会在相邻的片段和整体的两端处停住，也不会短于 1 个步长。',
      '加上 `locked` 的轨道和片段可以选中，但不能移动、不能分割。其他片段也不能进入已锁定的轨道。',
      '给轨道加上 `group` 后，片段只能在同一组的轨道之间移动（不让视频的片段落到声音的轨道上）。无论是拖动，还是按 Alt + ↑ / ↓，都会跳过其他组的轨道。省略了 `group` 的轨道之间，属于同一组。',
      '给片段加上 `trimLimit` 后，两端最多只能延长到那个长度（`start` 是起点一端还能向前、`end` 是终点一端还能向后延长多少秒）。用于不能比素材更长的片段。手柄会停在步长的内侧。缩短则不加限制。',
      '给片段加上 `peaks`（音频的峰值。0〜1）后，会在名称的下方绘制波形。它只是装饰，不会被读屏读出。峰值会铺到片段当前的时长上。拖动两端期间，峰值固定在时间上（缩短的部分会被遮住，延长的部分会空着）；拖动结束后，由使用方重新传入对应新时长的峰值。`VideoEditorPage` 会从素材的峰值（`media` 的 `peaks`）中，自行截取片段所使用的部分。',
      '传入 `onClipRemove` 后，会出现“删除片段”的按钮，使用方会收到删除选中片段的通知（在片段上按 Delete / Backspace 也一样）。片段消失后，读屏会读出它的名称，焦点移到同一轨道上相邻的片段。组件不具备撤销的途径，所以由使用方准备。',
      '触摸时，先长按片段（0.3 秒）再拖动。马上移动手指的话，可视区域会横向滚动。拖动途中按 Esc，就会取消。',
      '缩放比例（`zoom`）是每 1 秒对应的 px。默认是 40，每按一次按钮就变为 2 倍或一半（`minZoom` 默认是 5，`maxZoom` 是 320）。即使放大，可视区域正中间的时间也不会移动。可视区域不会跟着播放位置自行移动。',
      '步长（`step`）默认是 0.1 秒。移动、改变时长、播放位置，全都对齐到这个步长。轨道的高度是 `--g-media-timeline-track-size`（默认 3rem）。片段的颜色，通过给 `color` 传入 CSS 的颜色来更改。',
      '时间的方向不遵循文字的方向，所以在从右向左书写的语言中，左边也是起点。',
    ],
  },
  markers: {
    title: '标记',
    intro: '给 `MediaTimeline` 传入 `markers` 后，刻度带的下方会出现标记行。用来放置章节的开头、要修改的地方、节拍的位置这样的时间记号。标签的左端就是那个时间，竖线一直延伸到轨道的底部。组件不会改写 `markers`。移动后的结果通过 `onMarkerChange` 通知，添加的位置通过 `onMarkerAdd` 通知，由使用方重新生成数组。',
    exampleTitle: '添加标记，再移动',
    exampleDescription: '用“添加标记”，在播放位置加上一个标记。拖动标签，时间就会改变；按下标签，播放位置会移到那里，并打开修改名称和时间的输入框。',
    notes: [
      '能做什么，取决于传入了什么。传入 `onMarkerSelect`，标记会成为按钮；传入 `onMarkerChange`，就能移动；传入 `onMarkerAdd`，会出现“添加标记”的按钮。只传入 `markers` 时，只用于展示。',
      '按下时做什么，由使用方决定。组件只通知被按下的标记（移动播放位置、打开修改名称的输入框、删除，哪一种都能用）。',
      '移动的方式，是抓住拖动，或者按 Alt + ← / →。拖动期间只有标签和竖线在动，松开时只通知 1 次。不会移到整体时长之外。可以越过其他标记，也可以放在同一时间。',
      '不只依赖拖动操作。由使用方附上用数值修改所按下标记的时间的输入框（如上面的示例）。传入 `onMarkerChange` 而不传入 `onMarkerSelect` 时，开发时会给出警告。',
      '“添加标记”会把播放位置（`currentTime`）的秒数对齐到步长后通知。没有传入播放位置的期间，按钮不能按下。名称和 `id` 由使用方来定。',
      '标签会在下一个标记之前截断，显示为“…”（不会叠上去遮住名称）。但不会小于可按下的大小（24px）。紧贴结尾的标记，标签会伸到竖线的左侧。',
      '颜色，通过给 `color` 传入 CSS 的颜色来更改。不要只靠颜色区分种类（名称里也要写明）。',
      '给 `markers` 传入空数组时，标记行也会出现（能看到接下来要添加到哪里）。不想显示标记行的话，就不传入 `markers`。',
    ],
  },
  mixer: {
    title: '混音器',
    intro: '`Mixer` 把通道横向排列，并让每个通道具备音量（纵向的推子）、左右位置（声像）、静音、独奏和电平表。组件不播放声音，也不持有数值。更改后的数组通过 `onChannelsChange` 通知，由使用方更新 `channels`，并应用到声音上。',
    exampleTitle: '混合 3 个声音',
    exampleDescription: '按下“播放声音”后，会用 Web Audio 播放 3 个声音，电平表随之跳动。用推子决定音量，用声像决定左右，用静音和独奏决定让哪些通道发声。“总输出”是汇总之后的音量。',
    notes: [
      '只有传入了值的操作才会出现。传入 `pan` 的通道会出现声像的手柄，传入 `muted`、`solo` 的通道会出现各自的按钮，传入 `level` 的通道会出现电平表。未按下时，给 `muted`、`solo` 传入 `false`（省略的话，按钮不会出现）。也可以像总音量那样，做出只有音量的通道。',
      '音量是 0〜1（与 `HTMLMediaElement.volume`、`GainNode.gain` 方向相同），声像是 -1（左）〜 1（右）（与 `StereoPannerNode.pan` 相同）。范围之外的值，会收进范围内再绘制。',
      '考虑了静音和独奏之后的音量，由 `mixerGain(channel, channels)` 返回。静音时是 0。只要有任意一个通道处于独奏，没有独奏的通道就是 0。独奏不限于 1 个。没有传入 `solo` 的通道，不会因其他通道的独奏而停止发声。',
      '没有发声的通道（静音，或因其他通道的独奏而不发声），推子的颜色会变淡。',
      '电平表接收当前的振幅（0〜1），按 dB（-60〜0）的刻度绘制。传入 2 个值时，是左右 2 条。1 及以上是削波，柱条的颜色会改变，读屏会读作“削波”。组件不测量声音，所以振幅由使用方传入（Web Audio 的 `AnalyserNode` 等）。',
      '只使用电平表的话，用 `LevelMeter`（录音的输入、朗读语音的音量）。默认是横向，用 `orientation="vertical"` 变为纵向。',
      '推子是 `Modal.Slider` 的 `orientation="vertical"`。在混音器之外，也能作为纵向的滑块使用（下方是最小值）。',
      '通道在容器里放不下时，会横向滚动。通道的宽度是 5.5rem。名称放不下时，用省略号截断（读屏会读出完整的名称）。',
      '无论文字的方向如何，声像的左边都是左。',
    ],
  },
  captions: {
    title: '字幕编辑',
    intro: '`CaptionEditor` 以列表的形式修改带时间的字幕行（开始、结束、正文）。用于修订语音转写或视频生成得到的字幕。组件不持有数值。更改后的数组通过 `onCuesChange` 通知，由使用方更新 `cues`。',
    exampleTitle: '修改字幕',
    exampleDescription: '修改时间和正文后，下方的 WebVTT 会随即改变。移动播放位置的滑块时，在那个时间显示的行会带上标记。',
    notes: [
      '时间的输入框以“1:23.4”的形式显示。输入的文字，在移开焦点或按 Enter 时读取（也接受“83.4”“0:01:23.4”）。无法读取时，恢复为原来的值。↑ 和 ↓ 移动 1 个步长（`step`，默认 0.1 秒）。',
      '结束不晚于开始的行，会给出错误提示。与上一行重叠的行，只给出提示（重叠的字幕，在格式上是可以写的）。无论哪种，组件都不会修改数值。修改由人来做。',
      '行按传入的顺序原样绘制，不按时间排序（以免在输入开始时间的途中，行发生移动）。要排序的话，由使用方把 `cues` 排好序再传入。',
      '传入 `currentTime` 后，在那个时间显示的行会带上标记（背景和边框的颜色改变，序号变粗）。“添加字幕”会在那个位置、按时间顺序合适的地方创建一条 2 秒的行。不传入时，创建在最后一行之后。',
      '传入 `onSeek` 后，行上会出现“跳到此处”。传回的是行的开始时间，把它设给视频的 `currentTime`。',
      '传入 `duration` 后，时间会收进这个范围内。',
      '添加后，焦点移到新行的正文；删除后，焦点移到下一行的正文。添加和删除，读屏都会读出。',
      '与文件之间的转换，用 `parseCaptions(text)` 和 `formatCaptions(cues, format)`。读取时，会区分 WebVTT 和 SRT。写出时，默认是 WebVTT（传入 `\'srt\'` 则是 SRT），按开始时间从早到晚排列，正文为空的行不写出。',
      '写出的 WebVTT 可以传给 `VideoPlayer` 的 `tracks`（`URL.createObjectURL(new Blob([vtt], { type: \'text/vtt\' }))`）。',
      '在较窄的容器中，2 个时间排成一行，正文和按钮放在其下方。',
    ],
  },
  keys: {
    timelineIntro: '时间轴按 Tab 会按“工具栏 → 播放位置 → 标记 → 片段”的顺序移动（工具栏内用 ← → 移动）。标记按时间顺序排列。片段从上方的轨道开始，按时间顺序排列。紧跟在选中的片段之后的，是两端的手柄。',
    mixerIntro: '混音器按 Tab 会逐个通道按“声像 → 音量 → 静音 → 独奏”的顺序移动。手柄按 → 和 ↑ 增加 1 个步长，按 ← 和 ↓ 减少（Page Up / Page Down 大幅增减，Home / End 移到两端）。按钮用 Enter 或 Space 切换。',
    timelineCaption: '时间轴的键盘操作',
    timelineRows: [
      { key: 'Enter / Space', action: '选中片段 / 取消选中（在标记上，则通知它被按下）' },
      { key: 'Alt + ← / →', action: '把片段或标记移动 1 个步长（片段碰到相邻的片段时，会越过去）' },
      { key: 'Alt + ↑ / ↓', action: '移到上方 / 下方轨道（同一组）中最近的空位' },
      { key: 'Delete / Backspace', action: '删除焦点所在的片段（传入 `onClipRemove` 时）' },
      { key: '← / →', action: '把两端的手柄和播放位置移动 1 个步长（与波形相同）' },
      { key: 'Esc', action: '在拖动途中取消' },
    ],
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
      { part: 'MediaTimeline', when: '在多条轨道上排列素材、编排顺序和时长的地方（视频编辑、音频的叠录、字幕的排布）' },
      { part: 'Mixer', when: '决定多个声音的音量和左右的地方（视频的声音调整、音乐制作、直播的声音）' },
      { part: 'LevelMeter', when: '显示当前声音大小的地方（录音的输入、麦克风的确认）' },
      { part: 'CaptionEditor', when: '修改带时间的字幕行的地方（修订文字稿、制作视频字幕）' },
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
  timelineCodeCaption: '时间轴的用法',
  timelineCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="介绍视频"
  tracks={tracks} // [{ id, title, clips: [{ id, title, start, duration }] }]（秒）
  duration={30}
  currentTime={time}
  onSeek={setTime}
  selectedId={selectedId}
  onSelect={setSelectedId}
  // 组件不会改写 tracks。收到通知后，由使用方重新放置
  onClipChange={({ clip, trackId, start, duration }) => moveClip(clip.id, trackId, start, duration)}
  onClipSplit={({ clip, trackId, at }) => splitClip(clip.id, trackId, at)}
  onClipRemove={({ clip }) => removeClip(clip.id)}
/>`,
  markersCodeCaption: '标记的用法',
  markersCode: `import { MediaTimeline } from '@genelab/gassan';

<MediaTimeline
  label="介绍视频"
  tracks={tracks}
  duration={30}
  currentTime={time}
  onSeek={setTime}
  markers={markers} // [{ id, time, title }]（秒）
  onMarkerSelect={(marker) => setTime(marker.time)}
  // 组件不会改写 markers。收到通知后，由使用方重新生成
  onMarkerChange={({ marker, time }) => moveMarker(marker.id, time)}
  onMarkerAdd={(time) => addMarker(time)} // 播放位置的秒数
/>`,
  mixerCodeCaption: '混音器的用法',
  mixerCode: `import { Mixer, mixerGain } from '@genelab/gassan';

<Mixer
  label="混音器"
  channels={channels} // [{ id, title, volume, pan, muted, solo, level }]
  onChannelsChange={setChannels} // 更改后的数组会传回来
/>

// 应用到声音上（Web Audio 的示例）
for (const channel of channels) {
  nodes[channel.id].gain.gain.value = mixerGain(channel, channels); // 考虑了静音和独奏之后的音量
  nodes[channel.id].pan.pan.value = channel.pan ?? 0;
}`,
  captionsCodeCaption: '字幕编辑的用法',
  captionsCode: `import { CaptionEditor, formatCaptions, parseCaptions } from '@genelab/gassan';

// 把语音转写的结果（WebVTT 或 SRT）转成行的数组
const [cues, setCues] = useState(() => parseCaptions(transcript));

<CaptionEditor
  label="字幕"
  cues={cues}
  onCuesChange={setCues} // 更改后的数组会传回来
  duration={video.duration}
  currentTime={time} // 在这个时间显示的行会带上标记
  onSeek={(at) => (video.currentTime = at)}
/>

// 保存时
const vtt = formatCaptions(cues); // 传入 'srt' 则是 SRT`,
  a11yCaption: '波形、时间轴、混音器和字幕编辑的行为',
} satisfies typeof ja;
