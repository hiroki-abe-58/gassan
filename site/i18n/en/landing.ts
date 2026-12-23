import type ja from '../ja/landing';

export default {
  lead: 'The hero, feature, testimonial and call-to-action sections are the parts of a page that introduces a product (a landing page). The waitlist is a page that only takes an email address, before launch or while access is invite-only. All of them go inside the public page shell (`SiteLayout`).',
  sections: {
    title: 'Landing sections',
    intro:
      'Stack `HeroSection`, `FeatureSection`, `TestimonialSection` and `CtaSection` from the top inside `SiteLayout`. The space between sections opens up by itself when they sit next to each other. Pass the content (the copy, the destinations, the media) as props. The buttons in the sample lead to other samples (sign up, pricing, contact).',
    code: `import { CtaSection, FeatureSection, HeroSection, SiteLayout, TestimonialSection } from '@genelab/gassan';

<SiteLayout current="/">
  <HeroSection
    variant="split"
    eyebrow="New: booking pages are here"
    title="All of your team's work in one place"
    description="Handle customers, bookings and billing on the same screen."
    primary={{ label: 'Start for free', href: '/sign-up' }}
    secondary={{ label: 'See pricing', href: '/pricing' }}
    note="No credit card required"
    media={<img src="/screenshot.png" alt="The customer list screen" />}
  />
  <FeatureSection
    title="Make everyday work lighter"
    features={[
      { icon: <UsersIcon />, title: 'Customers', description: 'Keep contacts and the history of every exchange together.', href: '/features/customers' },
      { icon: <CalendarIcon />, title: 'Bookings', description: 'From checking availability to confirming, on a single page.' },
    ]}
  />
  <TestimonialSection
    title="What customers say"
    logos={[{ name: 'Borealis', src: '/logos/borealis.svg' }]}
    testimonials={[
      {
        quote: 'Far fewer people drop out halfway through sign-up.',
        name: 'Aoi Sato',
        role: 'Head of Design, Borealis',
        link: { label: 'Read the Borealis story', href: '/cases/borealis' },
      },
    ]}
  />
  <CtaSection
    title="Try it for free"
    description="You can be up and running in five minutes."
    primary={{ label: 'Start for free', href: '/sign-up' }}
    secondary={{ label: 'Talk to sales', href: '/contact' }}
  />
</SiteLayout>`,
  },
  soon: {
    title: 'A waitlist inside the hero',
    intro:
      'On a pre-launch page you can put the waitlist form (`WaitlistForm`) in the hero instead of buttons. `HeroSection` and `CtaSection` place whatever you pass as children below the buttons and above the note. In the sample, any address can join.',
    code: `import { HeroSection, WaitlistForm } from '@genelab/gassan';

<HeroSection
  eyebrow="Coming soon"
  title="Never miss a booking"
  description="We will invite you in the order you signed up, as soon as we are ready to launch."
  note="Joining is free. We will not email you about anything else."
>
  <WaitlistForm
    count={waiting}
    onSubmit={async ({ email }) => {
      const result = await joinWaitlist(email);
      if (!result.ok) return { error: result.message };
      return { position: result.position };
    }}
  />
</HeroSection>`,
  },
  waitlist: {
    title: 'Waitlist',
    intro:
      '`WaitlistPage` is a page with just a heading, a description and the sign-up form. Once you have joined, the form is replaced by the result (where the email will go and, if known, your place in line). In the sample, an address that starts with "taken" shows what happens when joining fails.',
    code: `import { WaitlistPage } from '@genelab/gassan';

<WaitlistPage
  count={waiting}
  sender="no-reply@example.com"
  onSubmit={async ({ email }) => {
    const result = await joinWaitlist(email);
    if (!result.ok) return { error: result.message };
    return { position: result.position };
  }}
  done={<a href={shareUrl}>Tell a friend</a>}
/>`,
  },
  behavior: {
    title: 'Design notes',
    body: [
      'A section is a part that only takes content and lays it out. The visual order and the reading order are the same (eyebrow → heading → description → buttons → note → media). CSS never reorders them.',
      'There is only one strong (primary) button per section. Buttons are drawn as links to their destinations (they go through the `linkComponent` of `SiteProvider`).',
      'The hero heading is the page heading (`h1`). When the page has its own heading elsewhere, set `headingLevel={2}`. The feature, testimonial and call-to-action sections each become a `section` named by its heading.',
      'A feature title is a heading one level below the section heading. When there is a page with more detail, the title itself becomes the link. Repeating "Learn more" once per feature would give a screen reader a list of links with the same name.',
      'Feature icons are decorative and are not announced. Never rely on the icon alone to carry meaning (always write a title and a description).',
      'A testimonial is a `figure`; the words are a `blockquote` and the speaker is the `figcaption`. The avatar is decorative (the name is shown next to it). Give the case-study link text that says which story it is, such as "Read the Borealis story".',
      'Logos are a named list. The alt text is the company name. Without an image, the name is shown as text. Preparing logo artwork that also works in dark mode is up to you.',
      'The layout is decided by the width of the section itself, not the screen. Even a `variant="split"` hero moves its media below the text where space is narrow. Features go from one column to two to the number you passed (`columns`); for testimonials, the minimum card width decides the number of columns.',
      'Only the call-to-action section is wrapped in a tinted surface. Testimonial cards use just a 1px line and the surface color.',
      'The waitlist asks only for an email address (and agreement to the terms and the privacy policy). Once you have joined, the form is replaced by the result and focus moves to it. When `onSubmit` returns `{ position }` your place in line is shown; when it returns `{ error }` the reason is shown.',
      'There are no moving backgrounds, no auto-rotating testimonials and no counting-up numbers.',
    ],
  },
  a11yCaption: 'Behavior of the landing sections and the waitlist',
  samples: {
    hero: {
      eyebrow: 'New: booking pages are here',
      title: "All of your team's work in one place",
      description: 'Handle customers, bookings and billing on the same screen. Less to type, and the next step is always in view.',
      primary: 'Start for free',
      secondary: 'See pricing',
      note: 'No credit card required. Try every feature for 14 days.',
    },
    features: {
      eyebrow: 'Features',
      title: 'Make everyday work lighter',
      description: 'The things you use most, in a shape that needs no guessing.',
      items: {
        customers: { title: 'Customers', description: 'Keep contacts and the history of every exchange together, person by person. Search, filter and export from the same table.' },
        booking: { title: 'Bookings', description: 'From checking availability to confirming, on a single page. Taken slots stay in place, so mis-taps are rare.' },
        billing: { title: 'Plans and billing', description: 'See the amount and date of the next invoice up front. Know how the price changes before you add seats.' },
        chat: { title: 'Chat', description: 'Team conversations right next to the work. Pick up reading where you left off.' },
        files: { title: 'Files', description: 'Keep documents sorted into folders. See upload progress and why an upload failed.' },
        audit: { title: 'Audit log', description: 'Keep a record of who did what and when. Filter by period and person, and export to CSV.' },
      },
    },
    voices: {
      eyebrow: 'Customer stories',
      title: 'What customers say',
      description: 'From small teams to companies of several hundred people.',
      items: {
        sato: {
          quote: 'Far fewer people drop out halfway through sign-up. I did not expect asking for less to change this much.',
          name: 'Aoi Sato',
          role: 'Head of Design, Borealis',
          link: 'Read the Borealis story',
        },
        mori: {
          quote: 'Half of our tickets used to be "what do I do next?" Now the screen says it first.',
          name: 'Haruto Mori',
          role: 'Customer Support, Lumina',
          link: 'Read the Lumina story',
        },
        hayashi: {
          quote: 'It can be used from start to finish with the keyboard alone, so we could give everyone in the company the same tool.',
          name: 'Mio Hayashi',
          role: 'IT, Kanata',
          link: 'Read the Kanata story',
        },
      },
    },
    cta: {
      title: 'Try it for free',
      description: 'You can be up and running in five minutes. As your team grows, you pay only for the seats you use.',
      primary: 'Start for free',
      secondary: 'Talk to sales',
      note: 'Free for 14 days. Cancel any time and you will not be charged.',
    },
    soon: {
      eyebrow: 'Coming soon',
      title: 'Never miss a booking',
      description: 'From checking availability to confirming, on a single page. We will invite you in the order you signed up, as soon as we are ready to launch.',
      note: 'Joining is free. We will not email you about anything else.',
      features: {
        title: 'What you get at launch',
        items: {
          slots: { title: 'Time slots', description: 'Taken slots stay in place. The number of open slots is stated in one line above them.' },
          calendar: { title: 'Calendar files', description: 'Add a confirmed booking to your own calendar.' },
          reminder: { title: 'Day-before reminders', description: 'An email reminder goes out the day before the booking.' },
        },
      },
    },
    waitlist: {
      taken: 'This address is already on the list.',
      share: 'This sample has no referral page',
      shareLink: 'Tell a friend',
    },
  },
} satisfies typeof ja;
