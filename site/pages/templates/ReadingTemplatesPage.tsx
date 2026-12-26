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

const IDS = ['P-54', 'P-55', 'P-56'];

export function ReadingTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, reading: t } = useT();
  return (
    <ComponentPage
      path="/templates/reading"
      rest={rest}
      title={nav.pages.templatesReading}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="list" title={t.list.title} intro={md(t.list.intro)}>
            <TemplateFrame
              title={t.list.title}
              height={900}
              variants={[
                { name: 'blog', label: t.list.variants.first },
                { name: 'blog-empty', label: t.list.variants.empty },
              ]}
            />
            <CodeBlock lang="tsx" code={t.list.code} />
          </Section>
          <Section id="article" title={t.article.title} intro={md(t.article.intro)}>
            <TemplateFrame
              title={t.article.title}
              height={900}
              variants={[
                { name: 'article', label: t.article.variants.long },
                { name: 'article-short', label: t.article.variants.short },
              ]}
            />
            <CodeBlock lang="tsx" code={t.article.code} />
          </Section>
          <Section id="outline" title={t.outline.title} intro={md(t.outline.intro)}>
            <CodeBlock lang="tsx" code={t.outline.code} />
          </Section>
          <Section id="docs" title={t.docs.title} intro={md(t.docs.intro)}>
            <TemplateFrame title={t.docs.title} height={900} variants={[{ name: 'docs', label: t.docs.title }]} />
            <CodeBlock lang="tsx" code={t.docs.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="ArticleListPageProps" title="ArticleListPage" />
          <ApiTable name="ArticleSummary" />
          <ApiTable name="ArticleTopic" />
          <ApiTable name="ArticlePageProps" title="ArticlePage" />
          <ApiTable name="ArticleAuthor" />
          <ApiTable name="ArticleCover" />
          <ApiTable name="PagerLink" />
          <ApiTable name="RichTextHeading" />
          <ApiTable name="DocsPageProps" title="DocsPage" />
          <ApiTable name="DocsNavSection" />
          <ApiTable name="DocsNavItem" />
        </>
      )}
      a11y={() => <SpecTable ids={[...IDS, 'U-54', 'U-55', 'I-43', 'P-03']} caption={t.a11yCaption} />}
    />
  );
}
