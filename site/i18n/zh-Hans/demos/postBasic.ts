import type ja from '../../ja/demos/postBasic';

export default {
  name: '佐藤葵',
  body: '决定把已约满的预约时段保留下来，而不移除。\n一旦移除，正要按下的时段，会在手指下变成另一个时间。',
  imageAlt: '分形图案',
  copy: '复制链接',
  report: '举报',
  copied: '已复制链接',
  reported: '已收到举报',
  comments: {
    date: '写成“12分钟前”这样，7 天以前的写成日期。绝对的日期和时间放在 title 中',
    handlers: '只有传入了操作的按钮才会显示。值由使用方保存',
    menu: '传入 menu 后，右上角会显示菜单按钮',
  },
} satisfies typeof ja;
