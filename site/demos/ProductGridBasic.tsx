import type { ReactNode } from 'react';

import { Badge, Button, Price, ProductCard, ProductGrid, RatingStars, toast } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function ProductGridBasic(): ReactNode {
  const t = useDemoText('productGridBasic');
  return (
    <div className="s-demo-wide">
      {/* t:grid */}
      <ProductGrid aria-label={t.label}>
        <ProductCard
          // t:link
          name={t.names.tee}
          href="#tee"
          image={{ src: 'media/product-tee-white.svg', alt: '' }}
          meta={t.brand}
          badges={<Badge tone="accent">{t.badgeNew}</Badge>}
          rating={<RatingStars value={4.6} count={212} size="sm" />}
          price={<Price amount={3960} note={t.taxIncluded} size="sm" />}
        />
        <ProductCard
          name={t.names.tote}
          href="#tote"
          image={{ src: 'media/product-tote-beige.svg', alt: '' }}
          meta={t.brand}
          badges={<Badge tone="error">{t.badgeSale}</Badge>}
          rating={<RatingStars value={4.1} count={58} size="sm" />}
          price={<Price amount={2640} compareAt={3300} note={t.taxIncluded} size="sm" />}
        />
        <ProductCard
          name={t.names.cap}
          href="#cap"
          image={{ src: 'media/product-cap-navy.svg', alt: '' }}
          meta={t.brand}
          rating={<RatingStars value={3.8} count={17} size="sm" />}
          price={<Price amount={4400} note={t.taxIncluded} size="sm" />}
        />
        <ProductCard
          name={t.names.mug}
          href="#mug"
          image={{ src: 'media/product-mug-white.svg', alt: '' }}
          meta={t.brand}
          price={<Price amount={1980} note={t.taxIncluded} size="sm" />}
          // t:actions
          actions={
            <Button size="sm" block onClick={() => toast.success(t.added)}>
              {t.addToCart}
            </Button>
          }
        />
      </ProductGrid>
    </div>
  );
}
