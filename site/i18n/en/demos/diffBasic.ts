import type ja from '../../ja/demos/diffBasic';

export default {
  label: 'Changes to the terms of service',
  before:
    'Article 3 (Fees)\nThe fee is 1,200 yen per month.\nPayment is taken on the 1st of each month.\n\nArticle 4 (Cancellation)\nYou can cancel at any time.\nThe fee for the month of cancellation is not refunded.\n\nArticle 5 (Notices)\nWe will tell you at least 14 days before the terms change.\nNotices are sent to your registered email address.',
  after:
    'Article 3 (Fees)\nThe fee is 1,500 yen per month.\nPayment is taken on the 1st of each month.\n\nArticle 4 (Cancellation)\nYou can cancel at any time.\nThe fee for the month of cancellation is refunded pro rata.\n\nArticle 5 (Notices)\nWe will tell you at least 30 days before the terms change.\nNotices are sent to your registered email address.\nThey also appear in the in-app announcements.',
  comments: {
    label: 'Name the diff by what it compares (screen readers announce the name)',
  },
} satisfies typeof ja;
