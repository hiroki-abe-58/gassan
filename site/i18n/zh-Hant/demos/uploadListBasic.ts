import type ja from '../../ja/demos/uploadListBasic';

export default {
  add: '加入 3 個檔案',
  names: ['店面外觀.jpg', '介紹影片.mp4', '報價單.pdf'],
  tooLarge: '超過 20 MB',
  comments: {
    progress: '上傳由使用端負責。以 items 傳入進度（0〜1）與階段',
    cancel: '等待中、上傳中的檔案的「取消上傳」',
    retry: '失敗的檔案的「重新上傳」',
  },
} satisfies typeof ja;
