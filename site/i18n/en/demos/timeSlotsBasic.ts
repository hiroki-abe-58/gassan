import type ja from '../../ja/demos/timeSlotsBasic';

export default {
  label: 'Visit time',
  fewLeft: 'Only 1 left',
  selected: '{0} is selected',
  empty: 'Choose a time',
  comments: {
    value: "The value is 24-hour 'HH:mm'. How it is shown (24-hour or 12-hour) follows the convention of the language, or hourCycle",
    taken: 'Keep a taken slot in the list as disabled. It cannot be chosen and gets a strikethrough',
    note: 'note appears below the time and is read as its description',
  },
} satisfies typeof ja;
