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

const IDS = ['P-65', 'P-66', 'P-67'];

export function SupportTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, support: t } = useT();
  return (
    <ComponentPage
      path="/templates/support"
      rest={rest}
      title={nav.pages.templatesSupport}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="help" title={t.help.title} intro={md(t.help.intro)}>
            <TemplateFrame title={t.help.title} height={900} variants={[{ name: 'help-center', label: t.help.title }]} />
            <CodeBlock lang="tsx" code={t.help.code} />
          </Section>
          <Section id="tickets" title={t.tickets.title} intro={md(t.tickets.intro)}>
            <TemplateFrame
              title={t.tickets.title}
              height={820}
              variants={[
                { name: 'app-tickets', label: t.tickets.listLabel },
                { name: 'app-ticket', label: t.tickets.detailLabel },
              ]}
            />
            <CodeBlock lang="tsx" code={t.tickets.code} />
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
          <ApiTable name="HelpCenterPageProps" title="HelpCenterPage" />
          <ApiTable name="HelpCategory" />
          <ApiTable name="HelpArticleLink" />
          <ApiTable name="TicketListPageProps" title="TicketListPage" />
          <ApiTable name="TicketSummary" />
          <ApiTable name="TicketDetailPageProps" title="TicketDetailPage" />
          <ApiTable name="TicketMessage" />
          <ApiTable name="TicketAttachment" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
