import type ja from '../../ja/demos/articleFeedbackBasic';

export default {
  contact: 'Still stuck? Contact support',
  voted: 'Answer received',
  commented: 'Comment received',
  comments: {
    vote: 'The answer is true (Yes) or false (No)',
    comment: 'Pass onComment, and a comment box appears after answering',
    children: 'Appears only after “No”',
  },
} satisfies typeof ja;
