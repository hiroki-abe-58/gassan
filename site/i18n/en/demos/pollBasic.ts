import type ja from '../../ja/demos/pollBasic';

export default {
  title: 'Community poll',
  question: 'What topic would you like us to cover at the next study session?',
  options: ['Accessibility', 'Measuring performance', 'Writing tests'],
  remaining: '2 days left',
  closedTitle: 'A closed poll',
  closedQuestion: 'What time of day do you get the most done? (Choose as many as you like)',
  closedOptions: ['Morning', 'Afternoon', 'Evening', 'Night'],
  comments: {
    options: 'The vote counts are held by your app. The results are listed in the order you pass them',
    vote: 'Once the vote is sent, the poll switches to the results. Adding to the count is up to your app (here, 1 vote is added on the spot)',
    closed: 'For a poll where any number of options can be chosen, pass the number of people who voted (voters) as the denominator of the percentages',
  },
} satisfies typeof ja;
