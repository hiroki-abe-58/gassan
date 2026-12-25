import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import GenerationQueueBasic from '../../demos/GenerationQueueBasic';
import generationQueueBasicSource from '../../demos/GenerationQueueBasic.tsx?raw';
import ThumbnailGridBasic from '../../demos/ThumbnailGridBasic';
import thumbnailGridBasicSource from '../../demos/ThumbnailGridBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-67', 'U-68'];

export function UiGenerationPage({ rest }: PageProps): ReactNode {
  const { nav, uiGeneration: t } = useT();
  return (
    <ComponentPage
      path="/ui/generation"
      rest={rest}
      title={nav.pages.uiGeneration}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="queue" title={t.queue.title} intro={md(t.queue.intro)}>
            <Example title={t.queue.exampleTitle} description={t.queue.exampleDescription} code={generationQueueBasicSource} demo="generationQueueBasic">
              <GenerationQueueBasic />
            </Example>
            <Prose>
              <Paras items={t.queue.notes} />
            </Prose>
          </Section>

          <Section id="thumbnails" title={t.thumbnails.title} intro={md(t.thumbnails.intro)}>
            <Example title={t.thumbnails.exampleTitle} description={t.thumbnails.exampleDescription} code={thumbnailGridBasicSource} demo="thumbnailGridBasic">
              <ThumbnailGridBasic />
            </Example>
            <Prose>
              <Paras items={t.thumbnails.notes} />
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
          <ApiTable name="GenerationQueueProps" title="GenerationQueue" />
          <ApiTable name="GenerationJob" />
          <ApiTable name="ThumbnailGridProps" title="ThumbnailGrid" />
          <ApiTable name="ThumbnailItem" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
