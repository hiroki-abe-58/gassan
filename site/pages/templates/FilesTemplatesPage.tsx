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

const IDS = ['P-45', 'P-46'];

export function FilesTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, files: t } = useT();
  return (
    <ComponentPage
      path="/templates/files"
      rest={rest}
      title={nav.pages.templatesFiles}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="manager" title={t.manager.title} intro={md(t.manager.intro)}>
            <TemplateFrame title={t.manager.title} height={860} variants={[{ name: 'app-files', label: t.manager.title }]} />
            <CodeBlock lang="tsx" code={t.manager.code} />
          </Section>
          <Section id="import" title={t.import.title} intro={md(t.import.intro)}>
            <TemplateFrame title={t.import.title} height={860} variants={[{ name: 'app-import', label: t.import.title }]} />
            <CodeBlock lang="tsx" code={t.import.code} />
          </Section>
          <Section id="csv" title={t.csv.title} intro={md(t.csv.intro)}>
            <CodeBlock lang="ts" code={t.csv.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="FileManagerPageProps" title="FileManagerPage" />
          <ApiTable name="FileFolder" />
          <ApiTable name="ImportPageProps" title="ImportPage" />
          <ApiTable name="ImportField" />
          <ApiTable name="ImportFailure" />
          <ApiTable name="ParseCsvOptions" />
          <ApiTable name="ToCsvOptions" />
          <ApiTable name="ReadCsvOptions" />
        </>
      )}
      a11y={() => <SpecTable ids={[...IDS, 'U-44', 'U-45']} caption={t.a11yCaption} />}
    />
  );
}
