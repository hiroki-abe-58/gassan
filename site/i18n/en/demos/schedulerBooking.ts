import type ja from '../../ja/demos/schedulerBooking';

export default {
  label: 'Booking slots',
  taken: 'Booked',
  closed: 'Closed',
  yours: 'Your booking',
  hint: 'Press a free time slot to select it.',
  picked: 'Selected one hour from {0}.',
  full: 'That time slot is already taken.',
  comments: {
    hours: 'Show business hours only, and make one slot one hour',
    slot: 'The time slot that was pressed (the start and end of a single slot). Your app decides whether to accept it',
  },
} satisfies typeof ja;
