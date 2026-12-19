import type ja from '../ja/uiPlayer';

export default {
  lead: 'VideoPlayer 和 AudioPlayer 是播放视频和音频的组件。不使用浏览器的 controls，播放、播放位置、音量、播放速度、字幕、全屏都用 gassan 的按钮和滑块来绘制。外观、名称和键盘操作，在任何浏览器和语言下都相同。',
  video: {
    title: '视频',
    intro: '在 `src` 里列出不同格式的候选，把字幕传给 `tracks`。控制栏始终显示在视频画面的下方，不会叠在画面上。',
    exampleTitle: '带字幕的视频',
    exampleDescription: '可以从字幕按钮中选择“日本語”“English”。进入全屏时，控制栏也一起全屏。',
  },
  audio: {
    title: '音频',
    intro: '音频是只有一行的控制栏。适合播放播客的单集或录音。可以用 `playbackRates` 决定可选的速度。',
    exampleTitle: '卡片中的音频',
    exampleDescription: '可选的速度限定为 4 个。',
  },
  chapters: {
    title: '从外部操作',
    intro: '播放状态不由组件持有，而是从 `video`、`audio` 元素读取。所以用 `mediaRef` 直接操作元素时，控制栏的滑块和时间也会跟着变。章节列表、从上次的位置继续播放、与文字稿联动，都可以用 `mediaRef` 和 `onTimeUpdate` 来做。',
    exampleTitle: '从章节中选择',
    exampleDescription: '按下章节的按钮，就会跳到那个位置。随着播放进行，标为当前章节的按钮会跟着切换。',
  },
  keys: {
    title: '键盘操作',
    intro: '按键只在焦点位于播放器内时有效。在页面的其他地方打字，不会影响播放。',
    tableCaption: '播放器的键盘操作',
    head: { key: '按键', action: '动作' },
    rows: [
      { key: 'k / Space', action: '播放与暂停。焦点在按钮上时，Space 是按下该按钮' },
      { key: '← / →', action: '后退、前进 5 秒' },
      { key: '↑ / ↓', action: '调高、调低音量。在播放位置的滑块上时，则移动位置' },
      { key: 'm', action: '静音与取消静音' },
      { key: 'f', action: '全屏与退出全屏（仅限视频）' },
      { key: 'Home / End', action: '在播放位置的滑块上，移到开头、结尾' },
      { key: 'Tab', action: '按与外观相同的顺序，依次经过控制栏中的各项操作' },
    ],
  },
  behavior: {
    title: '设计思路',
    body: [
      '控制栏始终显示在画面下方。叠在画面上、过一会儿就消失的控制栏，不把指针移上去就找不到，会挡住字幕，而且对有些人来说，消失之前的时间不够用。',
      '没有自动播放和循环播放。播放始终从用户的操作开始。',
      '播放位置的滑块用文字读出位置和时长（“1 分 23 秒，共 4 分 56 秒”）。看得见的时间显示，对读屏是隐藏的。',
      '“没有声音”作为同一种状态来呈现。无论是静音，还是音量为 0，静音按钮都处于按下的状态，音量滑块指向 0。',
      '字幕只加载要显示的那一条。只有 1 条时，是切换显示与不显示的按钮；有 2 条以上时，是从“关闭”和各语言中选择的菜单。',
      '全屏是把整个播放器全屏，所以控制栏和菜单可以照常使用。在 iPhone 这类不支持元素全屏的环境中，则交给操作系统的视频全屏。',
      '等待后续内容期间显示“处理中”的标记，无法读取时显示文字。两者都会被播报。',
      '在从右向左书写的语言中，控制栏也不翻转。播放的操作和播放位置，遵循的是时间的方向，而不是文字的方向。',
      '在较窄的容器里，以及用手指触摸的设备上，不显示音量滑块。静音按钮仍然保留，音量可以用设备的按键调节。',
    ],
  },
  codeCaption: '用法',
  code: "import { AudioPlayer, VideoPlayer } from '@genelab/gassan';\n\n<VideoPlayer\n  label=\"产品介绍\"\n  poster=\"/media/intro.jpg\"\n  src={[\n    { src: '/media/intro.webm', type: 'video/webm' },\n    { src: '/media/intro.mp4', type: 'video/mp4' },\n  ]}\n  tracks={[\n    { src: '/media/intro.ja.vtt', srcLang: 'ja', label: '日本語', default: true },\n    { src: '/media/intro.en.vtt', srcLang: 'en', label: 'English' },\n  ]}\n/>\n\n<AudioPlayer label=\"第 12 期节目\" src=\"/media/episode-12.mp3\" />",
  a11yCaption: '播放器的行为',
} satisfies typeof ja;
