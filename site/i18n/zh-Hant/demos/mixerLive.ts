import type ja from '../../ja/demos/mixerLive';

export default {
  label: '範例混音器',
  channels: { bass: '貝斯', pad: '鋪底', bell: '鈴音', master: '整體' },
  play: '播放聲音',
  stop: '停止',
  note: '按下「播放聲音」後，會播放 3 個音高不同的聲音。請留意音量。播放之前，也能操作把手與按鈕。',
  comments: {
    master: '整體的音量。不傳入聲像與獨奏，所以不會出現這些操作，也不會因為其他聲道的獨奏而靜默',
    sides: '整體的電平表是左右 2 條。分成左右，分別量測各自的振幅',
    chain: '聲音 → 音量（gain）→ 左右（pan）→ 量測處（meter）→ 整體',
    apply: '每次值改變時，就套用到聲音上。mixerGain 會回傳考慮靜音與獨奏之後的音量',
    meter: '播放期間，每次繪製時讀取目前的振幅（0〜1）',
    shown: '加上名稱與目前的振幅後傳入。傳入振幅的聲道會出現電平表',
    change: '會收到變更後的序列。元件不保存數值',
  },
} satisfies typeof ja;
