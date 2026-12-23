import type ja from '../../ja/demos/reactionButtonsBasic';

export default {
  like: '赞',
  repost: '转发',
  bookmark: '收藏',
  comments: {
    count: '数字会接在名称之后读出（“赞 1240”）。按下的状态通过 aria-pressed 传达',
    noCount: '不传 count，就不显示数字',
  },
} satisfies typeof ja;
