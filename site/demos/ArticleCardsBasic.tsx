import type { ReactNode } from 'react';

import { ArticleCard, ArticleGrid } from '@genelab/gassan';
import { useDemoText } from '../i18n';

export default function ArticleCardsBasic(): ReactNode {
  const t = useDemoText('articleCardsBasic');

  return (
    <div className="s-demo-wide" style={{ gap: 36 }}>
      {/* t:horizontal */}
      <ArticleCard
        orientation="horizontal"
        title={t.titles.slots}
        href="#slots"
        image={{ src: 'media/photo-1.jpg', alt: '' }}
        category={t.categories.design}
        excerpt={t.excerpts.slots}
        author={t.authors.sato}
        // t:date
        date="2026-12-01"
        readingMinutes={5}
      />
      {/* t:grid */}
      <ArticleGrid aria-label={t.label}>
        <ArticleCard
          title={t.titles.birthDate}
          href="#birth-date"
          image={{ src: 'media/photo-2.jpg', alt: '' }}
          category={t.categories.forms}
          excerpt={t.excerpts.birthDate}
          author={t.authors.mori}
          date="2026-11-20"
          readingMinutes={4}
        />
        <ArticleCard
          title={t.titles.close}
          href="#close"
          image={{ src: 'media/photo-3.jpg', alt: '' }}
          category={t.categories.design}
          excerpt={t.excerpts.close}
          author={t.authors.sato}
          date="2026-11-05"
          readingMinutes={7}
        />
        <ArticleCard
          title={t.titles.toast}
          href="#toast"
          image={{ src: 'media/photo-4.jpg', alt: '' }}
          category={t.categories.design}
          excerpt={t.excerpts.toast}
          author={t.authors.mori}
          date="2026-10-28"
          readingMinutes={3}
        />
      </ArticleGrid>
    </div>
  );
}
