import type ja from '../../ja/demos/thumbnailGridBasic';

export default {
  label: '曼德博集合的图片',
  alts: ['集合的全貌', '海马谷', '分叉的末端', '象谷'],
  captions: ['倍率 1', '倍率 120', '倍率 2,400', '倍率 60'],
  remove: '删除',
  removeNames: ['删除“集合的全貌”', '删除“海马谷”', '删除“分叉的末端”', '删除“象谷”'],
  restore: '恢复已删除的图片',
  comments: {
    open: '传出按下的图片的序号。让查看器从这张图片开始打开',
    actions: '针对每张图片的操作。即使看到的文字相同，也要在名称里写明是哪一张图片',
  },
} satisfies typeof ja;
