import type ja from '../../ja/demos/generationQueueBasic';

export default {
  add: '提交 3 个生成任务',
  names: ['整体的形状', '海马谷', '象谷'],
  details: ['4 张', '2 张', '1 张'],
  busy: '当前请求较多。请稍等片刻后重试。',
  comments: {
    progress: '生成由使用方负责。通过 items 传入进度（0〜1）和阶段',
    cancel: '等待中、生成中的行的“取消生成”',
    retry: '失败的行的“重新生成”',
  },
} satisfies typeof ja;
