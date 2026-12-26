import type ja from '../../ja/demos/countdownBasic';

export default {
  sale: 'Sale ends in',
  hold: 'Time left on your hold of this slot',
  holdDone: 'Time is up',
  confirm: 'Confirm booking',
  shorten: 'Set the time left to 10 seconds',
  again: 'Hold again',
  comments: {
    to: 'Pass the end time (not the length of time left). A re-render does not start the count over',
    complete: 'When it reaches 0, onComplete is called once',
    clock: 'Inside a sentence, use the clock form. largest decides the largest unit',
  },
} satisfies typeof ja;
