import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import PriceAndRating from '../../demos/PriceAndRating';
import priceAndRatingSource from '../../demos/PriceAndRating.tsx?raw';
import ProductGridBasic from '../../demos/ProductGridBasic';
import productGridBasicSource from '../../demos/ProductGridBasic.tsx?raw';
import RadioCardsBasic from '../../demos/RadioCardsBasic';
import radioCardsBasicSource from '../../demos/RadioCardsBasic.tsx?raw';
import SeatMapBasic from '../../demos/SeatMapBasic';
import seatMapBasicSource from '../../demos/SeatMapBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-51', 'U-52', 'U-53', 'I-44', 'U-83'];

export function UiProductPage({ rest }: PageProps): ReactNode {
  const { nav, uiProduct: t } = useT();
  return (
    <ComponentPage
      path="/ui/product"
      rest={rest}
      title={nav.pages.uiProduct}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="price" title={t.price.title} intro={md(t.price.intro)}>
            <Example title={t.price.exampleTitle} description={t.price.exampleDescription} code={priceAndRatingSource} demo="priceAndRating">
              <PriceAndRating />
            </Example>
          </Section>

          <Section id="card" title={t.card.title} intro={md(t.card.intro)}>
            <Example title={t.card.exampleTitle} description={t.card.exampleDescription} code={productGridBasicSource} demo="productGridBasic">
              <ProductGridBasic />
            </Example>
          </Section>

          <Section id="tiles" title={t.tiles.title} intro={md(t.tiles.intro)}>
            <Example title={t.tiles.exampleTitle} description={t.tiles.exampleDescription} code={radioCardsBasicSource} demo="radioCardsBasic">
              <RadioCardsBasic />
            </Example>
          </Section>

          <Section id="seats" title={t.seats.title} intro={md(t.seats.intro)}>
            <Example title={t.seats.exampleTitle} description={t.seats.exampleDescription} code={seatMapBasicSource} demo="seatMapBasic">
              <SeatMapBasic />
            </Example>
            <Prose>
              <Paras items={t.seats.notes} />
            </Prose>
            <CodeBlock lang="tsx" code={t.seats.code} />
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
          <ApiTable name="PriceProps" title="Price" />
          <ApiTable name="RatingStarsProps" title="RatingStars" />
          <ApiTable name="ProductCardProps" title="ProductCard" />
          <ApiTable name="ProductGridProps" title="ProductGrid" />
          <ApiTable name="RadioCardsProps" title="RadioCards" />
          <ApiTable name="RadioCardOption" />
          <ApiTable name="SeatMapProps" title="SeatMap" />
          <ApiTable name="SeatMapRow" />
          <ApiTable name="SeatMapSeat" />
          <ApiTable name="SeatMapZone" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
