import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import ArticleFeedbackBasic from '../../demos/ArticleFeedbackBasic';
import articleFeedbackBasicSource from '../../demos/ArticleFeedbackBasic.tsx?raw';
import NpsSurveyBasic from '../../demos/NpsSurveyBasic';
import npsSurveyBasicSource from '../../demos/NpsSurveyBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-59', 'I-46'];

export function UiSupportPage({ rest }: PageProps): ReactNode {
  const { nav, uiSupport: t } = useT();
  return (
    <ComponentPage
      path="/ui/support"
      rest={rest}
      title={nav.pages.uiSupport}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="helpful" title={t.helpful.title} intro={md(t.helpful.intro)}>
            <Example title={t.helpful.exampleTitle} description={t.helpful.exampleDescription} code={articleFeedbackBasicSource} demo="articleFeedbackBasic">
              <ArticleFeedbackBasic />
            </Example>
          </Section>

          <Section id="nps" title={t.nps.title} intro={md(t.nps.intro)}>
            <Example title={t.nps.exampleTitle} description={t.nps.exampleDescription} code={npsSurveyBasicSource} demo="npsSurveyBasic">
              <NpsSurveyBasic />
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
          <ApiTable name="ArticleFeedbackProps" title="ArticleFeedback" />
          <ApiTable name="NpsSurveyProps" title="NpsSurvey" />
          <ApiTable name="NpsValues" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
