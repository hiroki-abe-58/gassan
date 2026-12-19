import type ja from '../../ja/demos/uploadListBasic';

export default {
  add: '添加 3 个文件',
  names: ['店铺外观.jpg', '介绍视频.mp4', '报价单.pdf'],
  tooLarge: '超过 20 MB',
  comments: {
    progress: '上传由使用方负责。通过 items 传入进度（0〜1）和阶段',
    cancel: '等待中、上传中的文件的“取消上传”',
    retry: '失败的文件的“重新上传”',
  },
} satisfies typeof ja;
