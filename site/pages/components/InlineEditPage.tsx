import type { ReactNode } from 'react';

import { InlineEdit } from '@genelab/gassan';

import type { PageProps } from '../../routes';
import InlineEditProject from '../../demos/InlineEditProject';
import inlineEditProjectSource from '../../demos/InlineEditProject.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';
import { Specimens } from '../../ui/Specimens';

export function InlineEditPage({ rest }: PageProps): ReactNode {
  const { nav, inlineEdit: t } = useT();
  const { items, samples } = t.gallery;
  return (
    <ComponentPage
      path="/components/inline-edit"
      rest={rest}
      title={nav.pages.inlineEdit}
      lead={t.lead}
      ids={['I-40']}
      overview={() => (
        <>
          <Section id="gallery" title={t.gallery.title} intro={t.gallery.intro}>
            {/* 名前は部品が自分で持つ（「〜 を編集」）ので、見本の見出しとは結ばない */}
            <Specimens
              caption={t.gallery.title}
              items={[
                { label: items.basic, render: () => <InlineEdit label={samples.label} defaultValue={samples.value} /> },
                { label: items.empty, render: () => <InlineEdit label={samples.label} /> },
                { label: items.multiline, render: () => <InlineEdit label={samples.noteLabel} defaultValue={samples.note} multiline /> },
                { label: items.readOnly, render: () => <InlineEdit label={samples.label} defaultValue={samples.value} readOnly /> },
              ]}
            />
          </Section>

          <Section id="page" title={t.page.title} intro={md(t.page.intro)}>
            <Example title={t.page.exampleTitle} description={t.page.exampleDescription} code={inlineEditProjectSource} demo="inlineEditProject">
              <InlineEditProject />
            </Example>
          </Section>

          <Section id="keys" title={t.keys.title}>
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
        </>
      )}
      api={() => <ApiTable name="InlineEditProps" title="InlineEdit" />}
      a11y={() => <SpecTable ids={['I-40', 'K-04']} caption={t.a11yCaption} />}
    />
  );
}
