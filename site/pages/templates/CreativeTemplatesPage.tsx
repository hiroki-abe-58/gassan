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

const IDS = ['P-68'];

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
        </>
      )}
      api={() => (
        <>
          <ApiTable name="PhotoEditorPageProps" title="PhotoEditorPage" />
          <ApiTable name="PhotoEdits" />
          <ApiTable name="PhotoAspect" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
