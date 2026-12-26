import type ja from '../../ja/demos/timelineEdit';

export default {
  label: '介紹影片',
  tracks: { video: '影像', voice: '旁白', music: '音樂' },
  clips: { opening: '片頭', interview: '訪談', ending: '總結', voice1: '口白 1', voice2: '口白 2', bgm: 'BGM' },
  start: '起點',
  length: '長度',
  unit: '秒',
  pick: '選取片段後，可以用數值變更起點與長度。音樂的軌道已經鎖定。',
  comments: {
    group: '軌道的群組。片段只能在同一群組的軌道之間移動（影像的片段不會移到聲音的軌道）',
    locked: '已鎖定的軌道。可以選取，但無法移動',
    peaks: '畫在片段裡的波形（音訊的峰值。0〜1）。這裡用算式產生。真正的聲音可以用 readAudioPeaks 產生。峰值會對應到片段目前的長度',
    remove: '刪除選取的片段（按「刪除片段」，或在片段上按 Delete）。復原的途徑由使用端準備',
    place: '元件不會改寫 tracks。收到通知後，重新擺放片段（也可能移到另一條軌道）',
    split: '把選取的片段在播放位置分成 2 段。後半段會指定新的 id',
    bounds: '數值欄位的下限與上限。從前一個片段的終點，到下一個片段的起點',
    fields: '讓同樣的變更也能用數值完成（為無法拖曳的人提供的途徑。WCAG 2.5.7）',
  },
} satisfies typeof ja;
