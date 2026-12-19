import type ja from '../../ja/demos/richTextArticle';

export default {
  body: '본문',
  help: '제목·글머리 기호 목록·인용·코드·링크를 쓸 수 있습니다.',
  placeholder: '공지사항 본문 쓰기',
  initial:
    '<h2>연말연시 영업 안내</h2><p>12월 29일부터 1월 3일까지 <strong>창구 업무를 쉽니다</strong>.</p><ul><li>온라인 주문은 쉬는 동안에도 받습니다</li><li>발송은 1월 4일부터 차례로 진행합니다</li></ul><p>자세한 내용은 <a href="https://example.com/news">공지사항 목록</a>을 확인해 주세요.</p>',
  preview: '표시',
  html: '값(HTML)',
  comments: {
    value: '값은 HTML. 받은 것을 그대로 저장한다(서버에서는 sanitizeRichText를 거친다)',
    content: '표시는 RichTextContent에 넘긴다. dangerouslySetInnerHTML은 쓰지 않는다',
  },
} satisfies typeof ja;
