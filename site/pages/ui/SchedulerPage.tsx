import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import SchedulerBooking from '../../demos/SchedulerBooking';
import schedulerBookingSource from '../../demos/SchedulerBooking.tsx?raw';
import SchedulerCompact from '../../demos/SchedulerCompact';
import schedulerCompactSource from '../../demos/SchedulerCompact.tsx?raw';
import SchedulerTeam from '../../demos/SchedulerTeam';
import schedulerTeamSource from '../../demos/SchedulerTeam.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-42', 'U-43'];

export function UiSchedulerPage({ rest }: PageProps): ReactNode {
  const { nav, uiScheduler: t } = useT();
  return (
    <ComponentPage
      path="/ui/scheduler"
      rest={rest}
      title={nav.pages.uiScheduler}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="scheduler" title={t.scheduler.title} intro={t.scheduler.intro}>
            <Example title={t.scheduler.exampleTitle} description={t.scheduler.exampleDescription} code={schedulerTeamSource} demo="schedulerTeam">
              <SchedulerTeam />
            </Example>
            <DataTable caption={t.scheduler.keysCaption} head={[t.scheduler.head.key, t.scheduler.head.action]} rows={t.scheduler.rows.map((row) => [row.key, row.action])} />
            <Prose>
              <Paras items={t.scheduler.notes} />
            </Prose>
          </Section>

          <Section id="move" title={t.move.title} intro={t.move.intro}>
            <DataTable caption={t.move.keysCaption} head={[t.move.head.key, t.move.head.action]} rows={t.move.rows.map((row) => [row.key, row.action])} />
            <Prose>
              <Paras items={t.move.notes} />
            </Prose>
          </Section>

          <Section id="slots" title={t.slots.title} intro={t.slots.intro}>
            <Example title={t.slots.exampleTitle} description={t.slots.exampleDescription} code={schedulerBookingSource} demo="schedulerBooking">
              <SchedulerBooking />
            </Example>
            <Prose>
              <Paras items={t.slots.notes} />
            </Prose>
          </Section>

          <Section id="compact" title={t.compact.title} intro={t.compact.intro}>
            <Example title={t.compact.exampleTitle} description={t.compact.exampleDescription} code={schedulerCompactSource} demo="schedulerCompact">
              <SchedulerCompact />
            </Example>
          </Section>

          <Section id="data" title={t.data.title} intro={t.data.intro}>
            <DataTable
              caption={t.data.tableCaption}
              head={[t.data.head.form, t.data.head.meaning]}
              rows={t.data.rows.map((row) => [<code key="form">{row.form}</code>, row.meaning])}
            />
          </Section>

          <Section id="choose" title={t.choose.title}>
            <DataTable caption={t.choose.tableCaption} head={[t.choose.head.part, t.choose.head.when]} rows={t.choose.rows.map((row) => [row.part, row.when])} />
          </Section>

          <Section id="usage" title={t.codeCaption}>
            <CodeBlock lang="tsx" code={t.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="SchedulerProps" title="Scheduler" />
          <ApiTable name="SchedulerEvent" />
          <ApiTable name="SchedulerSlot" />
          <ApiTable name="SchedulerChange" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
