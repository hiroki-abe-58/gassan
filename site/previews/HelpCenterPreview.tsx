import type { ReactNode } from 'react';

import { HelpCenterPage } from '@genelab/gassan';

import { useT } from '../i18n';
import { ICON_PATHS, NavIcon } from './AppPreviews';
import { go, preview } from './shared';

/** ヘルプのカテゴリーの見本。行き先は、ドキュメントの見本。 */
const CATEGORIES = [
  { key: 'start', icon: ICON_PATHS.home, count: 12 },
  { key: 'billing', icon: ICON_PATHS.billing, count: 8 },
  { key: 'team', icon: ICON_PATHS.members, count: 6 },
  { key: 'booking', icon: ICON_PATHS.calendar, count: 9 },
  { key: 'security', icon: ICON_PATHS.key, count: 5 },
  { key: 'api', icon: ICON_PATHS.audit, count: 14 },
] as const;

const POPULAR = ['password', 'invoice', 'invite', 'csv'] as const;

/** ヘルプセンター。検索は検索の見本へ、カテゴリーはドキュメントの見本へ、記事は記事の見本へつなぐ。 */
export function HelpCenterPreview(): ReactNode {
  const s = useT().support.samples;
  return (
    <HelpCenterPage
      onSearch={() => go('search')}
      categories={CATEGORIES.map((category) => ({
        id: category.key,
        icon: <NavIcon d={category.icon} />,
        title: s.categories[category.key].title,
        description: s.categories[category.key].description,
        href: preview('docs'),
        count: category.count,
      }))}
      popular={POPULAR.map((key) => ({ title: s.popular[key], href: preview('article') }))}
    />
  );
}
