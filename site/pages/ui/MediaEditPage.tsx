import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import WaveformTrim from '../../demos/WaveformTrim';
import waveformTrimSource from '../../demos/WaveformTrim.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-69'];

export function UiMediaEditPage({ rest }: PageProps): ReactNode {
  const { nav, uiMediaEdit: t } = useT();
  return (
    <ComponentPage
      path="/ui/media-edit"
      rest={rest}
      title={nav.pages.uiMediaEdit}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="waveform" title={t.waveform.title} intro={md(t.waveform.intro)}>
            <Example title={t.waveform.exampleTitle} description={t.waveform.exampleDescription} code={waveformTrimSource} demo="waveformTrim">
              <WaveformTrim />
            </Example>
            <Prose>
              <Paras items={t.waveform.notes} />
            </Prose>
          </Section>

          <Section id="peaks" title={t.peaks.title} intro={md(t.peaks.intro)}>
            <Prose>
              <Paras items={t.peaks.notes} />
            </Prose>
          </Section>

          <Section id="keys" title={t.keys.title} intro={t.keys.intro}>
            <DataTable
              caption={t.keys.tableCaption}
              head={[t.keys.head.key, t.keys.head.action]}
              rows={t.keys.rows.map((row) => [<kbd key="key">{row.key}</kbd>, row.action])}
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
          <ApiTable name="WaveformProps" title="Waveform" />
          <ApiTable name="ReadAudioPeaksOptions" />
          <ApiTable name="AudioPeaks" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
