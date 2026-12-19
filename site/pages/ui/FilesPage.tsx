import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import FileBrowserBasic from '../../demos/FileBrowserBasic';
import fileBrowserBasicSource from '../../demos/FileBrowserBasic.tsx?raw';
import UploadListBasic from '../../demos/UploadListBasic';
import uploadListBasicSource from '../../demos/UploadListBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-44', 'U-45'];

export function UiFilesPage({ rest }: PageProps): ReactNode {
  const { nav, uiFiles: t } = useT();
  return (
    <ComponentPage
      path="/ui/files"
      rest={rest}
      title={nav.pages.uiFiles}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="browser" title={t.browser.title} intro={t.browser.intro}>
            <Example title={t.browser.exampleTitle} description={t.browser.exampleDescription} code={fileBrowserBasicSource} demo="fileBrowserBasic">
              <FileBrowserBasic />
            </Example>
            <Prose>
              <Paras items={t.browser.notes} />
            </Prose>
          </Section>

          <Section id="uploads" title={t.uploads.title} intro={t.uploads.intro}>
            <Example title={t.uploads.exampleTitle} description={t.uploads.exampleDescription} code={uploadListBasicSource} demo="uploadListBasic">
              <UploadListBasic />
            </Example>
            <Prose>
              <Paras items={t.uploads.notes} />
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
          <ApiTable name="FileBrowserProps" title="FileBrowser" />
          <ApiTable name="FileEntry" />
          <ApiTable name="UploadListProps" title="UploadList" />
          <ApiTable name="UploadItem" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
