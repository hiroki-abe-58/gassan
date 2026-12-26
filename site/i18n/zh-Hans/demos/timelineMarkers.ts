import type ja from '../../ja/demos/timelineMarkers';

export default {
  label: '介绍视频',
  tracks: { video: '视频', voice: '旁白' },
  clips: { opening: '片头', interview: '采访', ending: '总结', voice1: '旁白 1', voice2: '旁白 2' },
  names: { main: '正片', retake: '重拍', ending: '总结' },
  fresh: '标记',
  name: '名称',
  time: '时间',
  unit: '秒',
  remove: '删除这个标记',
  pick: '按下标记后，播放位置会移到那里，并可以修改名称和时间。',
  comments: {
    select: '会收到被按下的标记。这里把播放位置移到那里，并打开下方的输入框',
    move: '组件不会改写 markers。收到通知后，重新设置时间',
    add: '会收到播放位置的秒数。起好名称后添加，并打开输入框以便马上修改',
    fields: '让同样的更改也能用数值完成（为无法进行拖动操作的人准备的途径。WCAG 2.5.7）',
    remove: '删除后，按下的按钮也会消失。把焦点移到下方的说明文字上',
  },
} satisfies typeof ja;
