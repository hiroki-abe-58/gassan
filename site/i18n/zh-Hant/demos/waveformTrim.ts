import type ja from '../../ja/demos/waveformTrim';

export default {
  label: '第 12 集的音訊',
  play: '播放選取範圍',
  stop: '停止',
  comments: {
    read: '讀取音訊，轉成 240 個峰值。峰值也可以在伺服器產生後再傳入',
    scale: '除以最大的峰值，讓波形撐滿繪製區域（因為這段錄音比較安靜）',
    follow: '播放期間，每次繪製時都讀取位置（timeupdate 每秒只有幾次，線條會跳動）。在選取範圍的終點停止',
    peaks: '讀取完成之前，傳入空的序列與長度 0。只會顯示平直的線，不會顯示操作',
    seek: '會收到按下波形、拖曳或用方向鍵移動後的秒數。據此對齊音訊的位置',
  },
} satisfies typeof ja;
