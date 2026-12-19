import type ja from '../../ja/demos/richTextArticle';

export default {
  body: '內文',
  help: '可以使用標題、項目符號清單、引用、程式碼與連結。',
  placeholder: '撰寫公告內文',
  initial:
    '<h2>跨年期間營業公告</h2><p>12 月 29 日至 1 月 3 日，<strong>服務窗口暫停服務</strong>。</p><ul><li>休息期間仍接受線上訂購</li><li>自 1 月 4 日起依序出貨</li></ul><p>詳情請參閱<a href="https://example.com/news">公告列表</a>。</p>',
  preview: '顯示',
  html: '值（HTML）',
  comments: {
    value: '值是 HTML。把收到的內容直接儲存（在伺服器端要經過 sanitizeRichText）',
    content: '顯示時傳給 RichTextContent。不使用 dangerouslySetInnerHTML',
  },
} satisfies typeof ja;
