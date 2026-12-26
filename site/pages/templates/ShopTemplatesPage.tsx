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

const IDS = ['P-47', 'P-48'];

export function ShopTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, shop: t } = useT();
  return (
    <ComponentPage
      path="/templates/shop"
      rest={rest}
      title={nav.pages.templatesShop}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="list" title={t.list.title} intro={md(t.list.intro)}>
            <TemplateFrame title={t.list.title} height={900} variants={[{ name: 'shop-list', label: t.list.title }]} />
            <CodeBlock lang="tsx" code={t.list.code} />
          </Section>
          <Section id="detail" title={t.detail.title} intro={md(t.detail.intro)}>
            <TemplateFrame title={t.detail.title} height={900} variants={[{ name: 'shop-product', label: t.detail.title }]} />
            <CodeBlock lang="tsx" code={t.detail.code} />
          </Section>
          <Section id="variants" title={t.variants.title} intro={md(t.variants.intro)}>
            <CodeBlock lang="tsx" code={t.variants.code} />
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="ProductListPageProps" title="ProductListPage" />
          <ApiTable name="ProductListQuery" />
          <ApiTable name="ShopProduct" />
          <ApiTable name="ProductRating" />
          <ApiTable name="ProductDetailPageProps" title="ProductDetailPage" />
          <ApiTable name="ProductOptionGroup" />
          <ApiTable name="ProductReview" />
        </>
      )}
      a11y={() => <SpecTable ids={[...IDS, 'U-51', 'U-52', 'U-53', 'I-44', 'U-49']} caption={t.a11yCaption} />}
    />
  );
}
