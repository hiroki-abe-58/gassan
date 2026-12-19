import type ja from '../../ja/demos/richTextArticle';

export default {
  body: 'Body',
  help: 'You can use headings, bulleted lists, quotes, code and links.',
  placeholder: 'Write the body of the notice',
  initial:
    '<h2>Year-end and New Year closing days</h2><p>Our service desk <strong>will be closed</strong> from December 29 to January 3.</p><ul><li>We keep accepting online orders while we are closed</li><li>Orders ship in sequence from January 4</li></ul><p>For details, see the <a href="https://example.com/news">list of notices</a>.</p>',
  preview: 'Display',
  html: 'Value (HTML)',
  comments: {
    value: 'The value is HTML. Save what you receive as it is (on the server, run it through sanitizeRichText)',
    content: 'Pass it to RichTextContent to display it. Do not use dangerouslySetInnerHTML',
  },
} satisfies typeof ja;
