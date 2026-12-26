import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import PlayerAudio from '../../demos/PlayerAudio';
import playerAudioSource from '../../demos/PlayerAudio.tsx?raw';
import PlayerChapters from '../../demos/PlayerChapters';
import playerChaptersSource from '../../demos/PlayerChapters.tsx?raw';
import PlayerVideo from '../../demos/PlayerVideo';
import playerVideoSource from '../../demos/PlayerVideo.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-46', 'U-47'];

export function UiPlayerPage({ rest }: PageProps): ReactNode {
  const { nav, uiPlayer: t } = useT();
  return (
    <ComponentPage
      path="/ui/player"
      rest={rest}
      title={nav.pages.uiPlayer}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="video" title={t.video.title} intro={md(t.video.intro)}>
            <Example title={t.video.exampleTitle} description={t.video.exampleDescription} code={playerVideoSource} demo="playerVideo">
              <PlayerVideo />
            </Example>
          </Section>

          <Section id="audio" title={t.audio.title} intro={md(t.audio.intro)}>
            <Example title={t.audio.exampleTitle} description={t.audio.exampleDescription} code={playerAudioSource} demo="playerAudio">
              <PlayerAudio />
            </Example>
          </Section>

          <Section id="chapters" title={t.chapters.title} intro={md(t.chapters.intro)}>
            <Example title={t.chapters.exampleTitle} description={t.chapters.exampleDescription} code={playerChaptersSource} demo="playerChapters">
              <PlayerChapters />
            </Example>
          </Section>

          <Section id="keys" title={t.keys.title} intro={t.keys.intro}>
            <DataTable
              caption={t.keys.tableCaption}
              head={[t.keys.head.key, t.keys.head.action]}
              rows={t.keys.rows.map((row) => [<kbd key="key">{row.key}</kbd>, row.action])}
            />
          </Section>

          <Section id="behavior" title={t.behavior.title}>
            <Prose>
              <Paras items={t.behavior.body} />
            </Prose>
          </Section>

          <Section id="usage" title={t.codeCaption}>
            <CodeBlock lang="tsx" code={t.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="PlayerBaseProps" />
          <ApiTable name="VideoPlayerProps" title="VideoPlayer" />
          <ApiTable name="AudioPlayerProps" title="AudioPlayer" />
          <ApiTable name="PlayerSource" />
          <ApiTable name="PlayerTrack" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
