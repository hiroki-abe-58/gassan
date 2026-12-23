import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { md } from '../../ui/Markdown';
import { Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';
import { TemplateFrame } from '../../ui/TemplateFrame';

const IDS = ['P-52', 'P-53'];

export function BookingTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, booking: t } = useT();
  return (
    <ComponentPage
      path="/templates/booking"
      rest={rest}
      title={nav.pages.templatesBooking}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="booking" title={t.booking.title} intro={md(t.booking.intro)}>
            <TemplateFrame
              title={t.booking.title}
              height={900}
              variants={[
                { name: 'booking', label: t.booking.variants.salon },
                { name: 'booking-table', label: t.booking.variants.table },
              ]}
            />
            <CodeBlock lang="tsx" code={t.booking.code} />
          </Section>
          <Section id="availability" title={t.availability.title} intro={md(t.availability.intro)}>
            <CodeBlock lang="tsx" code={t.availability.code} />
          </Section>
          <Section id="detail" title={t.detail.title} intro={md(t.detail.intro)}>
            <TemplateFrame
              title={t.detail.title}
              height={900}
              variants={[
                { name: 'booking-detail', label: t.detail.variants.confirmed },
                { name: 'booking-thanks', label: t.detail.variants.thanks },
              ]}
            />
            <CodeBlock lang="tsx" code={t.detail.code} />
          </Section>
          <Section id="calendar" title={t.calendar.title} intro={md(t.calendar.intro)}>
            <CodeBlock lang="ts" code={t.calendar.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="BookingPageProps" title="BookingPage" />
          <ApiTable name="BookingService" />
          <ApiTable name="BookingStaff" />
          <ApiTable name="BookingValues" />
          <ApiTable name="TimeSlot" />
          <ApiTable name="CalendarOptions" />
          <ApiTable name="BookingDetailPageProps" title="BookingDetailPage" />
          <ApiTable name="BookingPlace" />
          <ApiTable name="BookingCalendarEvent" />
          <ApiTable name="ICalendarEvent" />
        </>
      )}
      a11y={() => <SpecTable ids={[...IDS, 'P-03', 'I-45', 'I-44', 'I-13', 'I-19']} caption={t.a11yCaption} />}
    />
  );
}
