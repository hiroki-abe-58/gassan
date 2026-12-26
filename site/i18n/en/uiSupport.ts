import type ja from '../ja/uiSupport';

export default {
  lead: 'ArticleFeedback and NpsSurvey are components that ask the people who used something for an answer: the “Was this page helpful?” at the end of an article, and a survey that asks how likely they are to recommend the product, from 0 to 10. In both, the same place is replaced by a thank-you after answering. The help center and support request pages are under “Help center and support requests” in the templates.',
  helpful: {
    title: 'The “Was this helpful?” question',
    intro:
      '`ArticleFeedback` goes at the end of a help article or a documentation page. Pressing “Yes” or “No” tells you through `onVote`, and the question is replaced by a thank-you. Pass `onComment`, and a comment box (optional) appears below the thank-you. `children` appear only after “No”, so you can put a link to contacting support there.',
    exampleTitle: 'The question at the end of an article',
    exampleDescription: 'Press “No”, and the comment box and a link to contacting support appear.',
  },
  nps: {
    title: 'Likelihood-to-recommend survey',
    intro:
      '`NpsSurvey` asks for a score (0 to 10) and a reason (optional). No score is selected at first. Submitting without choosing one shows the reason and moves focus to the first score. When and whom to ask, and closing or “later”, are decided by your app (place it inside a card or a modal).',
    exampleTitle: 'A survey inside a card',
    exampleDescription: 'Choose a score and submit, and it is replaced by a thank-you. Submit without choosing, and the reason is shown.',
  },
  behavior: {
    title: 'Design decisions',
    body: [
      '“Yes” and “No” are buttons inside a group (`role="group"`) named by the question. The button that was pressed becomes busy, and the other can no longer be pressed.',
      'After answering, the same container is replaced by the thank-you and takes focus. The button that was pressed disappears from the page, so left alone, focus would have nowhere to go.',
      'The name of the comment box changes with the answer. For “Yes”, it asks what worked well. For “No”, it asks what was missing. Submitting it empty returns focus to the box.',
      'The answer is given only once. There is no button to answer again. Nothing is counted either (the values are held by your app).',
      'The scores are 11 radio buttons. The arrow keys move between them, and Tab stops at the group only once. The question is the `legend`, and the labels at both ends (“0 Not at all likely”, “10 Extremely likely”) are read as the description of the group.',
      'No score is selected at first. No color is applied either. A default value, or a band from red to green, would pull the answer.',
      'In a wide container, the 11 scores line up in one row. In a narrow container, they wrap while keeping the size of the hit area (44px).',
      'On failure, the chosen score and the text that was written are kept, and the reason is shown.',
    ],
  },
  codeCaption: 'Usage',
  code: `import { ArticleFeedback, NpsSurvey } from '@genelab/gassan';

<ArticleFeedback
  onVote={(helpful) => api.vote(articleId, helpful)}
  onComment={({ helpful, comment }) => api.comment(articleId, helpful, comment)}
>
  <a href="/tickets/new">Still stuck? Contact support</a>
</ArticleFeedback>

<NpsSurvey
  onSubmit={async ({ score, comment }) => {
    await api.nps({ score, comment });
  }}
/>`,
  a11yCaption: 'How the components that ask for an answer behave',
} satisfies typeof ja;
