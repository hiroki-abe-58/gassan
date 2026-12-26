import type ja from '../../ja/demos/sortableSteps';

export default {
  label: 'Steps to publish',
  titles: ['Write the article', 'Add figures', 'Proofread', 'Set the publish date', 'Publish'],
  notes: ['Draft the headings and body text', 'Insert charts and screenshots', 'Check the terms and the numbers', 'Let the people involved know', 'Watch the response after it goes live'],
  hint: 'Drag the handle on the left, or press it and move the step from the menu.',
  moved: 'Moved “{0}” to position {1}.',
  comments: {
    items: 'Your app holds the order. onReorder hands you the order after the move',
  },
} satisfies typeof ja;
