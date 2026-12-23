import type ja from '../../ja/demos/articleCardsBasic';

export default {
  label: '最新文章',
  categories: { design: '设计', forms: '表单' },
  titles: {
    slots: '已约满的预约时段，保留而不移除',
    birthDate: '把出生日期的输入框分成 3 个的理由',
    close: '数一数模态框的关闭方式',
    toast: '轻提示在消失之前，来得及读完吗',
  },
  excerpts: {
    slots: '把已约满的时段移除，其他时段的位置就会变动。这里写一写决定用删除线把它保留下来的理由。',
    birthDate: '出生日期不让人用日历来选。直接输入数字更快。',
    close: 'Esc、遮罩层、关闭按钮、返回按钮。保留哪几条，由窗口的种类决定。',
    toast: '根据字数决定显示多长时间。',
  },
  authors: { sato: '佐藤葵', mori: '森阳斗' },
  comments: {
    horizontal: 'horizontal 的卡片，在自身宽度足够时会把图片放在旁边',
    grid: 'ArticleGrid 是带名称的列表。每张卡片各自成为一个列表项',
    date: "date 是 Date 或 'YYYY-MM-DD'。用 time 元素书写",
  },
} satisfies typeof ja;
