export default {
  label: '見本の字幕',
  position: '再生位置',
  seconds: '秒',
  file: 'captions.vtt',
  lines: ['こんにちは。月山の紹介です。', '字幕は、時間と文を持つ行の並びです。', 'この一覧で、時間と文を直せます。'],
  comments: {
    position: '見本には動画が無いので、再生位置はスライダーで動かす。実際は、動画の currentTime を渡す',
    change: '変えた後の並びが届く。部品は値を持たない',
    current: 'いまの再生位置。この時間に出ている行に印が付き、「字幕を足す」はこの位置に行を作る',
    seek: '行の「ここへ移動」。行の開始の時間が届くので、動画の currentTime に入れる',
    file: 'WebVTT に直す。Blob にして URL を作れば、VideoPlayer の tracks に渡せる',
  },
};
