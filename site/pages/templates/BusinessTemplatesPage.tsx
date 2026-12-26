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

const IDS = ['P-41', 'P-42', 'P-43', 'P-44'];

export function BusinessTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, business: t } = useT();
  const s = t.samples;
  return (
    <ComponentPage
      path="/templates/business"
      rest={rest}
      title={nav.pages.templatesBusiness}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="list" title={t.list.title} intro={md(t.list.intro)}>
            <TemplateFrame
              title={t.list.title}
              height={820}
              variants={[
                { name: 'app-customers', label: t.list.title },
                { name: 'app-customers-empty', label: s.customers.emptyVariant },
              ]}
            />
            <CodeBlock lang="tsx" code={t.list.code} />
          </Section>
          <Section id="detail" title={t.detail.title} intro={md(t.detail.intro)}>
            <TemplateFrame title={t.detail.title} height={860} variants={[{ name: 'app-customer', label: t.detail.title }]} />
            <CodeBlock lang="tsx" code={t.detail.code} />
          </Section>
          <Section id="form" title={t.form.title} intro={md(t.form.intro)}>
            <TemplateFrame
              title={t.form.title}
              height={860}
              variants={[
                { name: 'app-customer-edit', label: s.form.title },
                { name: 'app-customer-new', label: s.customers.add },
              ]}
            />
            <CodeBlock lang="tsx" code={t.form.code} />
          </Section>
          <Section id="dashboard" title={t.dashboard.title} intro={md(t.dashboard.intro)}>
            <TemplateFrame title={t.dashboard.title} height={900} variants={[{ name: 'app-analytics', label: t.dashboard.title }]} />
            <CodeBlock lang="tsx" code={t.dashboard.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="ResourceListPageProps" title="ResourceListPage" />
          <ApiTable name="ResourceQuery" />
          <ApiTable name="ResourceView" />
          <ApiTable name="ResourceDetailPageProps" title="ResourceDetailPage" />
          <ApiTable name="ResourceSection" />
          <ApiTable name="ResourceFormPageProps" title="ResourceFormPage" />
          <ApiTable name="ResourceFormSection" />
          <ApiTable name="DashboardPageProps" title="DashboardPage" />
          <ApiTable name="DashboardStat" />
          <ApiTable name="DashboardWidget" />
          <ApiTable name="DashboardLayout" />
        </>
      )}
      a11y={() => <SpecTable ids={[...IDS, 'P-03', 'U-25', 'U-26']} caption={t.a11yCaption} />}
    />
  );
}
