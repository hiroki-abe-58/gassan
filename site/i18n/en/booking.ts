import type ja from '../ja/booking';

export default {
  lead: 'A booking page and a booking detail page. The two pages of a service that reserves a slot on a day and at a time, such as a salon, a clinic, a restaurant or a consultation, provided as pages with content only. The open slots, the booking data and the confirmation email stay with your app; the pages take care of how people choose, telling them what needs fixing and how a booking is presented. Your app wraps them in the site frame (the header and footer).',
  booking: {
    title: 'Making a booking',
    intro:
      'A page that asks for the service, the staff member, the date and time, and the customer’s details, in that order. The booking stays in view on the right (below, when the container is narrow). Choosing a day calls `onValuesChange`, so pass that day’s slots again as `slots`. While you are checking, set `slotsLoading`. The line above the slots says how many times are available, or that none are, and it is announced whenever it changes. Keep taken slots in the list as `disabled`. Changing the day clears the chosen time. No field is flagged as an error until the form is submitted; if there is anything to fix, a summary appears at the top and focus moves to it. When everything is in place, the values arrive through `onSubmit`.',
    variants: { salon: 'Choosing a service and staff', table: 'Asking for the party size (signed in)' },
    code: `import { useState } from 'react';
import { BookingPage, type BookingValues } from '@genelab/gassan';

import { book, useSlots } from './api'; // The open slots and the booking request

export function Booking({ navigate }) {
  const [values, setValues] = useState<BookingValues>();
  // The slots for the chosen service, staff and day. Fetched again whenever they change
  const { slots, loading } = useSlots(values?.service, values?.staff, values?.date);

  return (
    <BookingPage
      services={[
        { value: 'cut', label: 'Cut', description: 'Shampoo and blow-dry included', duration: 60, price: 6600 },
        { value: 'color', label: 'Color', duration: 120, price: 9900 },
      ]}
      staff={[
        { value: 'any', label: 'No preference' },
        { value: 'sato', label: 'Sato', description: 'Salon manager' },
      ]}
      calendar={{ min: today, max: twoMonthsLater, isDateDisabled: isClosed }}
      slots={slots}
      slotsLoading={loading}
      onValuesChange={setValues}
      onSubmit={async (next) => {
        const result = await book(next);
        if (result.error) return { error: result.error }; // “This time has just been taken”
        navigate('/bookings/' + result.id);
      }}
      submitNote="Free cancellation until 6 PM the day before."
    />
  );
}`,
  },
  availability: {
    title: 'Passing availability',
    intro:
      "Dates and times are exchanged as values on the shop’s clock (`'2026-12-24'` and `'14:00'`). `calendar` decides which days are accepted (`min`, `max` and `isDateDisabled`). If availability depends on the service or the staff, fetch the slots again from the values `onValuesChange` gives you. A slot that is taken after it was chosen is treated as not chosen. Put anything that affects availability, such as the party size or the course, in `children` (it appears before the date and time). If the price depends on the party size, pass the calculated value as `price`. With `askCustomer={false}`, the page does not ask for the name and contact details (for people who are signed in). For bookings across time zones (an online consultation), convert the slots to the viewer’s time before passing them, and write the time zone in `timeHelp`.",
    code: `const [values, setValues] = useState<BookingValues>();
const [guests, setGuests] = useState(2);
const { slots, loading } = useSlots(values?.date, guests);

<BookingPage
  askCustomer={false} // Do not ask signed-in people for their name and contact details
  calendar={{ min: today, isDateDisabled: isClosed }}
  // [{ time: '18:00' }, { time: '18:30', disabled: true }, { time: '19:00', note: 'Only 1 left' }]
  slots={slots}
  slotsLoading={loading}
  timeHelp="Seating is limited to 2 hours."
  price={guests * 5500}
  onValuesChange={setValues}
  onSubmit={(next) => book({ ...next, guests })}
>
  {/* Appears before the date and time. You hold the value yourself */}
  <GuestsField value={guests} onValueChange={setGuests} />
</BookingPage>`,
  },
  detail: {
    title: 'Booking details',
    intro:
      'The page people see after they have booked. It lists the booking number, the booking date and the status, then the booking itself (service, staff, date and time, price and payment), the location, and the rules for changes and cancellation. The date and time are written in the `timeZone` of `SiteProvider`, with the name of the time zone added. Pass `calendarEvent`, and an “Add to calendar” link appears, which downloads an iCalendar file (.ics) holding the single event. You can put a notice below the heading (`children`), so by changing `title` it also serves as the “thank you” page right after a booking is made.',
    variants: { confirmed: 'A confirmed booking', thanks: 'Right after booking' },
    code: `import { Banner, BookingDetailPage, Button } from '@genelab/gassan';

export function Booking({ booking, justBooked }) {
  return (
    <BookingDetailPage
      title={justBooked ? 'Thank you for your booking' : undefined}
      breadcrumbs={[{ label: 'Booking history', href: '/bookings' }, { label: booking.number }]}
      bookingNumber={booking.number}
      placedAt={booking.placedAt}
      status={{ label: 'Confirmed', tone: 'success' }}
      start={booking.start} // '2026-12-24T05:00:00Z'. Written in the timeZone of SiteProvider
      end={booking.end}
      service={booking.service}
      staff={booking.staff}
      price={booking.price}
      payment="Pay at the salon on the day"
      place={{ name: booking.shop, lines: [booking.address, booking.phone], mapHref: booking.mapUrl }}
      policy="You can change or cancel free of charge until 6 PM the day before."
      calendarEvent={{ uid: booking.number + '@example.com', title: booking.shop + ' ' + booking.service }}
      actions={<Button onAction={() => cancel(booking.id)}>Cancel booking</Button>}
    >
      {justBooked ? <Banner tone="success">We’ve received your booking. We’ve sent you a confirmation email.</Banner> : null}
    </BookingDetailPage>
  );
}`,
  },
  calendar: {
    title: 'Calendar files',
    intro:
      '`toICalendar` returns an iCalendar (RFC 5545) string for a single event. Use it to attach the event to the confirmation email, or to build the link yourself. The date and time are written in UTC, so the app that receives the file converts them to the viewer’s time zone. Make `uid` a globally unique name (add your own domain to the booking number). Importing again with the same `uid` is treated as the same event. Lines are folded at 75 octets, and `;`, `,` and line breaks are escaped.',
    code: `import { toICalendar } from '@genelab/gassan';

const file = toICalendar({
  uid: booking.number + '@example.com',
  title: 'Atlas Salon Cut',
  start: booking.start,
  end: booking.end,
  updatedAt: booking.updatedAt,
  location: '1-2-3 Jingumae, Shibuya-ku, Tokyo',
  url: 'https://example.com/bookings/' + booking.id,
});

// Attach it to the confirmation email (text/calendar. The file name ends in .ics)
await sendMail({
  to: booking.email,
  attachments: [{ filename: 'booking.ics', content: file, contentType: 'text/calendar; charset=utf-8' }],
});`,
  },
  samples: {
    services: {
      cut: 'Cut',
      cutText: 'Shampoo and blow-dry included',
      color: 'Color',
      colorText: 'From root touch-ups to full color',
      consult: 'Hair consultation',
      consultText: 'For first-time visitors. We talk with you for about 15 minutes',
      perm: 'Perm',
      permText: 'Currently unavailable',
    },
    staff: { any: 'No preference', sato: 'Aoi Sato', satoText: 'Salon manager', mori: 'Haruto Mori', moriText: 'Colorist' },
    fewLeft: 'Only 1 left',
    cancelNote: 'Free cancellation until 6 PM the day before.',
    table: {
      title: 'Reserve a table',
      description: 'Reserve a table for the chef’s tasting course (¥5,500 per person, tax included).',
      guests: 'Party size',
      guestsOf: 'Party of {0}',
      timeHelp: 'Seating is limited to 2 hours.',
    },
    detail: {
      history: 'Booking history',
      confirmed: 'Confirmed',
      payment: 'Pay at the salon on the day',
      shop: 'Atlas Salon Omotesando',
      address: '1-2-3 Jingumae, Shibuya-ku, Tokyo 150-0001',
      phone: '03-1234-5678',
      policy: 'You can change or cancel free of charge until 6 PM the day before. Cancellations after that are charged 50% of the price.',
      change: 'Change date and time',
      cancel: 'Cancel booking',
      actionDone: 'This is a sample, so the booking does not change.',
      eventTitle: 'Atlas Salon {0}',
      note: 'Requests',
      noteText: 'I’d like my bangs on the short side.',
      thanksTitle: 'Thank you for your booking',
      thanksText: 'We’ve received your booking. We’ve sent a confirmation email to {0}.',
    },
  },
  a11yCaption: 'How the booking templates behave',
} satisfies typeof ja;
