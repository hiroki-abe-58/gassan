import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';
import { TemplateFrame } from '../../ui/TemplateFrame';

const IDS = ['P-68', 'P-69', 'P-70', 'P-71', 'P-72'];

export function CreativeTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, creative: t } = useT();
  return (
    <ComponentPage
      path="/templates/creative"
      rest={rest}
      title={nav.pages.templatesCreative}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="editor" title={t.editor.title} intro={md(t.editor.intro)}>
            <TemplateFrame title={t.editor.title} height={980} variants={[{ name: 'app-photo-editor', label: t.editor.title }]} />
            <CodeBlock lang="tsx" code={t.editor.code} />
          </Section>
          <Section id="behavior" title={t.behavior.title}>
            <Prose>
              <Paras items={t.behavior.body} />
            </Prose>
          </Section>
          <Section id="generation" title={t.generation.title} intro={md(t.generation.intro)}>
            <TemplateFrame title={t.generation.title} height={980} variants={[{ name: 'app-generation', label: t.generation.title }]} />
            <CodeBlock lang="tsx" code={t.generation.code} />
          </Section>
          <Section id="generation-behavior" title={t.generationBehavior.title}>
            <Prose>
              <Paras items={t.generationBehavior.body} />
            </Prose>
          </Section>
          <Section id="inpaint" title={t.inpaint.title} intro={md(t.inpaint.intro)}>
            <TemplateFrame title={t.inpaint.title} height={980} variants={[{ name: 'app-inpaint', label: t.inpaint.title }]} />
            <CodeBlock lang="tsx" code={t.inpaint.code} />
          </Section>
          <Section id="inpaint-behavior" title={t.inpaintBehavior.title}>
            <Prose>
              <Paras items={t.inpaintBehavior.body} />
            </Prose>
          </Section>
          <Section id="video" title={t.video.title} intro={md(t.video.intro)}>
            <TemplateFrame title={t.video.title} height={1180} variants={[{ name: 'app-video-editor', label: t.video.title }]} />
            <CodeBlock lang="tsx" code={t.video.code} />
          </Section>
          <Section id="video-behavior" title={t.videoBehavior.title}>
            <Prose>
              <Paras items={t.videoBehavior.body} />
            </Prose>
          </Section>
          <Section id="audio" title={t.audio.title} intro={md(t.audio.intro)}>
            <TemplateFrame title={t.audio.title} height={1180} variants={[{ name: 'app-audio-editor', label: t.audio.title }]} />
            <CodeBlock lang="tsx" code={t.audio.code} />
          </Section>
          <Section id="audio-behavior" title={t.audioBehavior.title}>
            <Prose>
              <Paras items={t.audioBehavior.body} />
            </Prose>
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="PhotoEditorPageProps" title="PhotoEditorPage" />
          <ApiTable name="PhotoEdits" />
          <ApiTable name="PhotoAspect" />
          <ApiTable name="GenerationStudioPageProps" title="GenerationStudioPage" />
          <ApiTable name="GenerationRequest" />
          <ApiTable name="GenerationResult" />
          <ApiTable name="GenerationSize" />
          <ApiTable name="InpaintPageProps" title="InpaintPage" />
          <ApiTable name="InpaintRequest" />
          <ApiTable name="InpaintResult" />
          <ApiTable name="VideoEditorPageProps" title="VideoEditorPage" />
          <ApiTable name="VideoProject" />
          <ApiTable name="VideoEditorTrack" />
          <ApiTable name="VideoEditorClip" />
          <ApiTable name="VideoEditorMedia" />
          <ApiTable name="AudioEditorPageProps" title="AudioEditorPage" />
          <ApiTable name="AudioProject" />
          <ApiTable name="AudioEditorTrack" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
