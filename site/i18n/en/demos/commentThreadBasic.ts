import type ja from '../../ja/demos/commentThreadBasic';

export default {
  label: 'Comments',
  author: 'Author',
  names: { mori: 'Haruto Mori', sato: 'Aoi Sato', hayashi: 'Mio Hayashi', you: 'You' },
  texts: {
    question: 'Is the strikethrough there so that it does not depend on color alone?',
    answer: 'Yes. With a paler color alone, some people find them hard to tell apart.',
    kept: 'Replies to a deleted comment stay as they are.',
    more1: 'It is good that a screen reader reads it as “unavailable”, too.',
    more2: 'It also helps that the number of open slots is clear from the single line above the slots.',
  },
  comments: {
    replyCount: 'The total number of replies. If it is more than replies, a button to show the rest appears',
    deleted: 'A deleted comment has its text replaced, and only its replies are kept',
    reply: 'The reply button opens a box below that comment. On success, change the value and pass it again',
    load: 'Load the remaining replies and add them to replies',
  },
} satisfies typeof ja;
