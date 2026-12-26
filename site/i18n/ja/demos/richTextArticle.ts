export default {
  body: '本文',
  help: '見出し・箇条書き・引用・コード・リンクが使える。',
  placeholder: 'お知らせの本文を書く',
  initial:
    '<h2>年末年始の営業について</h2><p>12 月 29 日から 1 月 3 日まで、<strong>窓口を休みます</strong>。</p><ul><li>オンラインの注文は、休みの間も受け付けます</li><li>発送は 1 月 4 日から順に行います</li></ul><p>くわしくは<a href="https://example.com/news">お知らせの一覧</a>をご覧ください。</p>',
  preview: '表示',
  html: '値（HTML）',
  comments: {
    value: '値は HTML。受け取ったものをそのまま保存する（サーバーでは sanitizeRichText を通す）',
    content: '表示は RichTextContent に渡す。dangerouslySetInnerHTML は使わない',
  },
};
