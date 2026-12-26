import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import CaptionEdit from '../../demos/CaptionEdit';
import captionEditSource from '../../demos/CaptionEdit.tsx?raw';
import MixerLive from '../../demos/MixerLive';
import mixerLiveSource from '../../demos/MixerLive.tsx?raw';
import TimelineEdit from '../../demos/TimelineEdit';
import timelineEditSource from '../../demos/TimelineEdit.tsx?raw';
import TimelineMarkers from '../../demos/TimelineMarkers';
import timelineMarkersSource from '../../demos/TimelineMarkers.tsx?raw';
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

const IDS = ['U-69', 'U-70', 'U-76', 'U-77', 'U-74', 'U-71', 'U-72', 'U-73'];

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

          <Section id="timeline" title={t.timeline.title} intro={md(t.timeline.intro)}>
            <Example title={t.timeline.exampleTitle} description={t.timeline.exampleDescription} code={timelineEditSource} demo="timelineEdit">
              <TimelineEdit />
            </Example>
            <Prose>
              <Paras items={t.timeline.notes} />
            </Prose>
          </Section>

          <Section id="markers" title={t.markers.title} intro={md(t.markers.intro)}>
            <Example title={t.markers.exampleTitle} description={t.markers.exampleDescription} code={timelineMarkersSource} demo="timelineMarkers">
              <TimelineMarkers />
            </Example>
            <Prose>
              <Paras items={t.markers.notes} />
            </Prose>
          </Section>

          <Section id="mixer" title={t.mixer.title} intro={md(t.mixer.intro)}>
            <Example title={t.mixer.exampleTitle} description={t.mixer.exampleDescription} code={mixerLiveSource} demo="mixerLive">
              <MixerLive />
            </Example>
            <Prose>
              <Paras items={t.mixer.notes} />
            </Prose>
          </Section>

          <Section id="captions" title={t.captions.title} intro={md(t.captions.intro)}>
            <Example title={t.captions.exampleTitle} description={t.captions.exampleDescription} code={captionEditSource} demo="captionEdit">
              <CaptionEdit />
            </Example>
            <Prose>
              <Paras items={t.captions.notes} />
            </Prose>
          </Section>

          <Section id="keys" title={t.keys.title} intro={t.keys.intro}>
            <DataTable
              caption={t.keys.tableCaption}
              head={[t.keys.head.key, t.keys.head.action]}
              rows={t.keys.rows.map((row) => [<kbd key="key">{row.key}</kbd>, row.action])}
            />
            <Prose>
              <Paras items={[t.keys.timelineIntro]} />
            </Prose>
            <DataTable
              caption={t.keys.timelineCaption}
              head={[t.keys.head.key, t.keys.head.action]}
              rows={t.keys.timelineRows.map((row) => [<kbd key="key">{row.key}</kbd>, row.action])}
            />
            <Prose>
              <Paras items={[t.keys.mixerIntro]} />
            </Prose>
          </Section>

          <Section id="choose" title={t.choose.title}>
            <DataTable caption={t.choose.tableCaption} head={[t.choose.head.part, t.choose.head.when]} rows={t.choose.rows.map((row) => [row.part, row.when])} />
          </Section>

          <Section id="usage" title={t.codeCaption}>
            <CodeBlock lang="tsx" code={t.code} />
          </Section>

          <Section id="timeline-usage" title={t.timelineCodeCaption}>
            <CodeBlock lang="tsx" code={t.timelineCode} />
          </Section>

          <Section id="markers-usage" title={t.markersCodeCaption}>
            <CodeBlock lang="tsx" code={t.markersCode} />
          </Section>

          <Section id="mixer-usage" title={t.mixerCodeCaption}>
            <CodeBlock lang="tsx" code={t.mixerCode} />
          </Section>

          <Section id="captions-usage" title={t.captionsCodeCaption}>
            <CodeBlock lang="tsx" code={t.captionsCode} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="WaveformProps" title="Waveform" />
          <ApiTable name="ReadAudioPeaksOptions" />
          <ApiTable name="AudioPeaks" />
          <ApiTable name="MediaTimelineProps" title="MediaTimeline" />
          <ApiTable name="MediaTrack" />
          <ApiTable name="MediaClip" />
          <ApiTable name="MediaClipChange" />
          <ApiTable name="MediaClipSplit" />
          <ApiTable name="MediaClipRemove" />
          <ApiTable name="MediaMarker" />
          <ApiTable name="MediaMarkerChange" />
          <ApiTable name="MixerProps" title="Mixer" />
          <ApiTable name="MixerChannel" />
          <ApiTable name="MixerChange" />
          <ApiTable name="LevelMeterProps" title="LevelMeter" />
          <ApiTable name="CaptionEditorProps" title="CaptionEditor" />
          <ApiTable name="CaptionCue" />
          <ApiTable name="CaptionChange" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
