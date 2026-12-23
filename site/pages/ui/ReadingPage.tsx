import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import ArticleCardsBasic from '../../demos/ArticleCardsBasic';
import articleCardsBasicSource from '../../demos/ArticleCardsBasic.tsx?raw';
import TableOfContentsBasic from '../../demos/TableOfContentsBasic';
import tableOfContentsBasicSource from '../../demos/TableOfContentsBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-54', 'U-55'];

export function UiReadingPage({ rest }: PageProps): ReactNode {
  const { nav, uiReading: t } = useT();
  return (
    <ComponentPage
      path="/ui/reading"
      rest={rest}
      title={nav.pages.uiReading}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="toc" title={t.toc.title} intro={md(t.toc.intro)}>
            <Example title={t.toc.exampleTitle} description={t.toc.exampleDescription} code={tableOfContentsBasicSource} demo="tableOfContentsBasic">
              <TableOfContentsBasic />
            </Example>
          </Section>

          <Section id="card" title={t.card.title} intro={md(t.card.intro)}>
            <Example title={t.card.exampleTitle} description={t.card.exampleDescription} code={articleCardsBasicSource} demo="articleCardsBasic">
              <ArticleCardsBasic />
            </Example>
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
          <ApiTable name="TableOfContentsProps" title="TableOfContents" />
          <ApiTable name="TocItem" />
          <ApiTable name="ArticleCardProps" title="ArticleCard" />
          <ApiTable name="ArticleGridProps" title="ArticleGrid" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
