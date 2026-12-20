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

const IDS = ['P-49', 'P-50', 'P-51'];

export function CheckoutTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, checkout: t } = useT();
  return (
    <ComponentPage
      path="/templates/checkout"
      rest={rest}
      title={nav.pages.templatesCheckout}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="cart" title={t.cart.title} intro={md(t.cart.intro)}>
            <TemplateFrame title={t.cart.title} height={900} variants={[{ name: 'shop-cart', label: t.cart.title }]} />
            <CodeBlock lang="tsx" code={t.cart.code} />
          </Section>
          <Section id="checkout" title={t.checkout.title} intro={md(t.checkout.intro)}>
            <TemplateFrame
              title={t.checkout.title}
              height={900}
              variants={[
                { name: 'shop-checkout', label: t.checkout.variants.guest },
                { name: 'shop-checkout-member', label: t.checkout.variants.member },
              ]}
            />
            <CodeBlock lang="tsx" code={t.checkout.code} />
          </Section>
          <Section id="methods" title={t.methods.title} intro={md(t.methods.intro)}>
            <CodeBlock lang="tsx" code={t.methods.code} />
          </Section>
          <Section id="order" title={t.order.title} intro={md(t.order.intro)}>
            <TemplateFrame
              title={t.order.title}
              height={900}
              variants={[
                { name: 'shop-order', label: t.order.variants.shipped },
                { name: 'shop-order-thanks', label: t.order.variants.thanks },
              ]}
            />
            <CodeBlock lang="tsx" code={t.order.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="CartPageProps" title="CartPage" />
          <ApiTable name="CartLine" />
          <ApiTable name="CartCoupon" />
          <ApiTable name="CheckoutPageProps" title="CheckoutPage" />
          <ApiTable name="CheckoutMethod" />
          <ApiTable name="CheckoutSavedAddress" />
          <ApiTable name="CheckoutValues" />
          <ApiTable name="OrderDetailPageProps" title="OrderDetailPage" />
          <ApiTable name="OrderProgress" />
          <ApiTable name="OrderShipment" />
          <ApiTable name="OrderItem" />
          <ApiTable name="OrderAmount" />
        </>
      )}
      a11y={() => <SpecTable ids={[...IDS, 'P-03', 'P-32', 'I-44', 'I-07', 'I-27']} caption={t.a11yCaption} />}
    />
  );
}
