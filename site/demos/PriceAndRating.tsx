import type { ReactNode } from 'react';

import { DescriptionList, Price, RatingStars } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function PriceAndRating(): ReactNode {
  const t = useDemoText('priceAndRating');
  return (
    <div className="s-demo-wide">
      <DescriptionList
        items={[
          { term: t.plain, details: <Price amount={8800} note={t.taxIncluded} /> },
          {
            term: t.sale,
            // t:compare
            details: <Price amount={6600} compareAt={8800} note={t.taxIncluded} size="lg" />,
          },
          {
            term: t.monthly,
            // t:locale
            details: <Price amount={12} currency="USD" note={t.perMonth} />,
          },
          {
            term: t.rating,
            // t:stars
            details: <RatingStars value={4.2} count={128} showValue />,
          },
          { term: t.small, details: <RatingStars value={3.5} size="sm" /> },
        ]}
      />
    </div>
  );
}
