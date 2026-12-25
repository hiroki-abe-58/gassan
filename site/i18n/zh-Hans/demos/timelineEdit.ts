import type ja from '../../ja/demos/timelineEdit';

export default {
  label: '介绍视频',
  tracks: { video: '视频', voice: '旁白', music: '音乐' },
  clips: { opening: '片头', interview: '采访', ending: '总结', voice1: '旁白 1', voice2: '旁白 2', bgm: 'BGM' },
  start: '起点',
  length: '时长',
  unit: '秒',
  pick: '选中片段后，可以用数值修改起点和时长。音乐轨道已锁定。',
  comments: {
    group: '轨道的组。片段只能在同一组的轨道之间移动（视频的片段不会移到声音的轨道）',
    locked: '已锁定的轨道。可以选中，但不能移动',
    peaks: '在片段里面绘制的波形（音频的峰值。0〜1）。这里是用算式生成的。从真实的音频，可以用 readAudioPeaks 生成。峰值会铺到片段当前的时长上',
    remove: '删除选中的片段（用“删除片段”，或在片段上按 Delete）。撤销的途径由使用方准备',
    place: '组件不会改写 tracks。收到通知后，重新放置片段（也可能移到别的轨道）',
    split: '把选中的片段在播放位置分成 2 段。给后半段分配新的 id',
    bounds: '数值输入框的下限和上限。从前一个片段的终点，到后一个片段的起点',
    fields: '让同样的更改也能用数值完成（为无法进行拖动操作的人准备的途径。WCAG 2.5.7）',
  },
} satisfies typeof ja;
