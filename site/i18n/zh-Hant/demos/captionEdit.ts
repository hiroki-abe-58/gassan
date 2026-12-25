import type ja from '../../ja/demos/captionEdit';

export default {
  label: '範例字幕',
  position: '播放位置',
  seconds: '秒',
  file: 'captions.vtt',
  lines: ['大家好，這裡為您介紹 gassan。', '字幕由帶有時間與文字的列排列而成。', '在這份清單中，可以修改時間與文字。'],
  comments: {
    position: '範例沒有影片，所以用滑桿移動播放位置。實際使用時，傳入影片的 currentTime',
    change: '會收到變更後的序列。元件不保存數值',
    current: '目前的播放位置。這個時間正在顯示的列會加上標記，「新增字幕」會在這個位置建立一列',
    seek: '列上的「跳到此處」。會收到該列的開始時間，把它寫入影片的 currentTime',
    file: '轉成 WebVTT。做成 Blob 並建立 URL 後，就能傳給 VideoPlayer 的 tracks',
  },
} satisfies typeof ja;
