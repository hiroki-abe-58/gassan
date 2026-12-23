import type ja from '../../ja/demos/commentThreadBasic';

export default {
  label: '评论',
  author: '作者',
  names: { mori: '森阳斗', sato: '佐藤葵', hayashi: '林美绪', you: '你' },
  texts: {
    question: '画删除线，是为了不只依赖颜色吗？',
    answer: '是的。只用浅色的话，有些人很难分辨。',
    kept: '对已删除评论的回复，会原样保留。',
    more1: '读屏时会读作“不可选”，这一点也很好。',
    more2: '空位的数量从时段上方的一行文字就能知道，也很方便。',
  },
  comments: {
    replyCount: '回复的总数。比 replies 多时，会显示加载其余回复的按钮',
    deleted: '已删除的评论会替换掉文字，只保留回复',
    reply: '按下回复按钮，会在该评论的下方打开输入框。发送成功后，改值再重新传入',
    load: '加载其余的回复，加进 replies',
  },
} satisfies typeof ja;
