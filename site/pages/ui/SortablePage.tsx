import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import KanbanTasks from '../../demos/KanbanTasks';
import kanbanTasksSource from '../../demos/KanbanTasks.tsx?raw';
import SortableColumns from '../../demos/SortableColumns';
import sortableColumnsSource from '../../demos/SortableColumns.tsx?raw';
import SortableSteps from '../../demos/SortableSteps';
import sortableStepsSource from '../../demos/SortableSteps.tsx?raw';
import TransferListBasic from '../../demos/TransferListBasic';
import transferListBasicSource from '../../demos/TransferListBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-40', 'U-41', 'U-85'];

export function UiSortablePage({ rest }: PageProps): ReactNode {
  const { nav, uiSortable: t } = useT();
  return (
    <ComponentPage
      path="/ui/sortable"
      rest={rest}
      title={nav.pages.uiSortable}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="sortable" title={t.sortable.title} intro={t.sortable.intro}>
            <Example title={t.sortable.exampleTitle} description={t.sortable.exampleDescription} code={sortableStepsSource} demo="sortableSteps">
              <SortableSteps />
            </Example>
            <Example title={t.sortable.horizontalTitle} description={t.sortable.horizontalDescription} code={sortableColumnsSource} demo="sortableColumns">
              <SortableColumns />
            </Example>
            <DataTable caption={t.sortable.keysCaption} head={[t.sortable.head.key, t.sortable.head.action]} rows={t.sortable.rows.map((row) => [row.key, row.action])} />
            <Prose>
              <Paras items={t.sortable.notes} />
            </Prose>
          </Section>

          <Section id="kanban" title={t.kanban.title} intro={t.kanban.intro}>
            <Example title={t.kanban.exampleTitle} description={t.kanban.exampleDescription} code={kanbanTasksSource} demo="kanbanTasks">
              <KanbanTasks />
            </Example>
            <DataTable caption={t.kanban.keysCaption} head={[t.kanban.head.key, t.kanban.head.action]} rows={t.kanban.rows.map((row) => [row.key, row.action])} />
            <Prose>
              <Paras items={t.kanban.notes} />
            </Prose>
          </Section>

          <Section id="transfer" title={t.transfer.title} intro={t.transfer.intro}>
            <Example title={t.transfer.exampleTitle} description={t.transfer.exampleDescription} code={transferListBasicSource} demo="transferListBasic">
              <TransferListBasic />
            </Example>
            <DataTable caption={t.transfer.keysCaption} head={[t.transfer.head.key, t.transfer.head.action]} rows={t.transfer.rows.map((row) => [row.key, row.action])} />
            <Prose>
              <Paras items={t.transfer.notes} />
            </Prose>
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
          <ApiTable name="SortableListProps" title="SortableList" />
          <ApiTable name="SortableMove" />
          <ApiTable name="KanbanBoardProps" title="KanbanBoard" />
          <ApiTable name="KanbanColumn" />
          <ApiTable name="KanbanMove" />
          <ApiTable name="TransferListProps" title="TransferList" />
          <ApiTable name="TransferItem" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
