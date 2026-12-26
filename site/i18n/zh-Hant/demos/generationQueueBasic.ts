import type ja from '../../ja/demos/generationQueueBasic';

export default {
  add: '送出 3 個生成',
  names: ['整體的形狀', '海馬谷', '象谷'],
  details: ['4 張', '2 張', '1 張'],
  busy: '目前較為壅塞。請稍候再試一次。',
  comments: {
    progress: '生成由使用端負責。以 items 傳入進度（0〜1）與階段',
    cancel: '等待中、生成中的列的「取消生成」',
    retry: '失敗的列的「重新生成」',
  },
} satisfies typeof ja;
