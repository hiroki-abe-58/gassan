import type ja from '../../ja/demos/dateTimeEvent';

export default {
  start: 'Start',
  end: 'End',
  endHelp: 'Can’t be earlier than the start. Choose a date, and the same time as the start is filled in.',
  comments: {
    value: "The value is 'YYYY-MM-DDTHH:mm' (no time zone). It is passed once both the date and the time are set",
    min: 'Pass min / max as a date and time. The time is limited too, only while the boundary day is selected',
  },
} satisfies typeof ja;
