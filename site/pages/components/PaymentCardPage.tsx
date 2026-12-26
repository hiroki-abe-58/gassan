import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import PaymentCardForm from '../../demos/PaymentCardForm';
import paymentCardFormSource from '../../demos/PaymentCardForm.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { ComponentPage } from '../../ui/ComponentPage';
import { DataTable } from '../../ui/DataTable';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { KeyPoint, Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

export function PaymentCardPage({ rest }: PageProps): ReactNode {
  const { nav, paymentCard: t } = useT();
  return (
    <ComponentPage
      path="/components/payment-card"
      rest={rest}
      title={nav.pages.paymentCard}
      lead={t.lead}
      ids={['I-41']}
      overview={() => (
        <>
          <Section id="form" title={t.form.title} intro={t.form.intro}>
            <Example title={t.form.exampleTitle} description={t.form.exampleDescription} code={paymentCardFormSource} demo="paymentCardForm">
              <PaymentCardForm />
            </Example>
          </Section>

          <Section id="functions" title={t.functions.title} intro={t.functions.intro}>
            <DataTable
              caption={t.functions.tableCaption}
              head={[t.functions.head.name, t.functions.head.does]}
              rows={t.functions.rows.map((row, index) => [<code key="name">{row.name}</code>, md(row.does, `f${String(index)}`)])}
            />
            <Prose>
              <Paras items={t.functions.body} />
            </Prose>
          </Section>

          <Section id="security" title={t.security.title}>
            <KeyPoint>{md(t.security.callout)}</KeyPoint>
            <Prose>
              <Paras items={t.security.body} />
            </Prose>
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="PaymentCardFieldsProps" title="PaymentCardFields" />
          <ApiTable name="PaymentCard" />
        </>
      )}
      a11y={() => <SpecTable ids={['I-41', 'I-25']} caption={t.a11yCaption} />}
    />
  );
}
