import type ja from '../../ja/demos/timelineMarkers';

export default {
  label: '介紹影片',
  tracks: { video: '影像', voice: '旁白' },
  clips: { opening: '片頭', interview: '訪談', ending: '總結', voice1: '口白 1', voice2: '口白 2' },
  names: { main: '正片', retake: '重拍', ending: '總結' },
  fresh: '標記',
  name: '名稱',
  time: '時間',
  unit: '秒',
  remove: '刪除這個標記',
  pick: '按下標記後，播放位置會移到該處，並可以修改名稱與時間。',
  comments: {
    select: '會收到按下的標記。這裡把播放位置移到該處，並開啟下方的欄位',
    move: '元件不會改寫 markers。收到通知後，重新設定時間',
    add: '會收到播放位置的秒數。加上名稱後新增，並開啟欄位以便立刻修改',
    fields: '讓同樣的變更也能用數值完成（為無法拖曳的人提供的途徑。WCAG 2.5.7）',
    remove: '刪除後，按下的按鈕也會消失。把焦點移到下方的說明文字',
  },
} satisfies typeof ja;
