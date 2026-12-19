import type { ReactNode } from 'react';

import { RichTextEditor } from '@genelab/gassan';

import type { PageProps } from '../../routes';
import RichTextArticle from '../../demos/RichTextArticle';
import richTextArticleSource from '../../demos/RichTextArticle.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';
import { Specimens } from '../../ui/Specimens';

/** 道具（tools の名前）と、値に書く要素。名前は仕様のまま（訳さない）。 */
const FORMATS = [
  ['bold', 'strong'],
  ['italic', 'em'],
  ['underline', 'u'],
  ['strike', 's'],
  ['link', 'a'],
  ['heading', 'h2'],
  ['subheading', 'h3'],
  ['bulletList', 'ul'],
  ['numberList', 'ol'],
  ['quote', 'blockquote'],
  ['codeBlock', 'pre'],
] as const;

export function RichTextPage({ rest }: PageProps): ReactNode {
  const { nav, richText: t } = useT();
  const { items, samples } = t.gallery;
  return (
    <ComponentPage
      path="/components/rich-text"
      rest={rest}
      title={nav.pages.richText}
      lead={t.lead}
      ids={['I-42', 'I-43']}
      overview={() => (
        <>
          <Section id="gallery" title={t.gallery.title} intro={md(t.gallery.intro)}>
            <Specimens
              wide
              caption={t.gallery.title}
              items={[
                { label: items.basic, render: (labelId) => <RichTextEditor aria-labelledby={labelId} placeholder={samples.placeholder} /> },
                {
                  label: items.compact,
                  render: (labelId) => (
                    <RichTextEditor aria-labelledby={labelId} tools={['bold', 'italic', 'link', 'bulletList']} rows={3} placeholder={samples.commentPlaceholder} />
                  ),
                },
                { label: items.disabled, render: (labelId) => <RichTextEditor aria-labelledby={labelId} defaultValue={samples.disabledValue} rows={2} disabled /> },
              ]}
            />
          </Section>

          <Section id="page" title={t.page.title} intro={md(t.page.intro)}>
            <Example title={t.page.exampleTitle} description={t.page.exampleDescription} code={richTextArticleSource} demo="richTextArticle">
              <RichTextArticle />
            </Example>
          </Section>

          <Section id="formats" title={t.formats.title} intro={md(t.formats.intro)}>
            <DataTable
              caption={t.formats.tableCaption}
              head={[t.formats.head.tool, t.formats.head.element, t.formats.head.note]}
              rows={FORMATS.map(([tool, element]) => [<code key="tool">{tool}</code>, <code key="element">{element}</code>, md(t.formats.notes[tool])])}
            />
          </Section>

          <Section id="content" title={t.content.title}>
            <Prose>
              <Paras items={t.content.body} />
            </Prose>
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
      api={() => (
        <>
          <ApiTable name="RichTextEditorProps" title="RichTextEditor" />
          <ApiTable name="RichTextContentProps" title="RichTextContent" />
          <ApiTable name="RichTextOptions" title="sanitizeRichText(html, options)" />
        </>
      )}
      a11y={() => <SpecTable ids={['I-42', 'I-43', 'W-01']} caption={t.a11yCaption} />}
    />
  );
}
