import type ja from '../../ja/demos/richTextArticle';

export default {
  body: '正文',
  help: '可以使用标题、项目符号列表、引用、代码和链接。',
  placeholder: '填写公告的正文',
  initial:
    '<h2>年末年初的营业安排</h2><p>12 月 29 日至 1 月 3 日，<strong>窗口暂停服务</strong>。</p><ul><li>休息期间，线上订单照常受理</li><li>1 月 4 日起按顺序发货</li></ul><p>详情请查看<a href="https://example.com/news">公告列表</a>。</p>',
  preview: '显示',
  html: '值（HTML）',
  comments: {
    value: '值是 HTML。收到后原样保存（在服务器端要经过 sanitizeRichText）',
    content: '显示时交给 RichTextContent。不使用 dangerouslySetInnerHTML',
  },
} satisfies typeof ja;
