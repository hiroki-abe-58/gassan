export default {
  label: '章のあるサンプル動画',
  chapters: '章',
  titles: ['はじめに（0:00）', '使い方（0:05）', 'まとめ（0:10）'],
  comments: {
    starts: '章の始まり（秒）',
    state: 'onTimeUpdate で再生位置を受け取り、いまの章を決める',
    seek: 'video 要素を直に動かす。帯のつまみと時間は、要素の合図で付いてくる',
  },
};
