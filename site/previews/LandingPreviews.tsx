import type { ReactNode } from 'react';

import { CtaSection, FeatureSection, HeroSection, SiteLayout, TestimonialSection, WaitlistForm, WaitlistPage, toast, type WaitlistResult } from '@genelab/gassan';

import { useT } from '../i18n';
import { ICON_PATHS, NavIcon } from './AppPreviews';
import { preview, wait } from './shared';

/** 機能の見本。題は、その機能の見本のページへのリンクになる。 */
const FEATURES = [
  { key: 'customers', icon: ICON_PATHS.customers, to: 'app-customers' },
  { key: 'booking', icon: ICON_PATHS.calendar, to: 'booking' },
  { key: 'billing', icon: ICON_PATHS.billing, to: 'app-billing' },
  { key: 'chat', icon: ICON_PATHS.chat, to: 'app-chat' },
  { key: 'files', icon: ICON_PATHS.files, to: 'app-files' },
  { key: 'audit', icon: ICON_PATHS.audit, to: 'app-audit-log' },
] as const;

/** 公開の前のページの、機能の見本（行き先は、まだ無い）。 */
const SOON_FEATURES = [
  { key: 'slots', icon: ICON_PATHS.calendar },
  { key: 'calendar', icon: ICON_PATHS.files },
  { key: 'reminder', icon: ICON_PATHS.bell },
] as const;

/** 使っている会社の見本（架空の名前。絵は持たないので、名前を文字で出す）。 */
const LOGOS = ['Borealis', 'Lumina', 'Kanata', 'Hakobune', 'Minato Works'];

const VOICES = ['sato', 'mori', 'hayashi'] as const;

/** 順番待ちの登録の見本。「taken」で始まるアドレスは、登録できない。 */
function useJoin(): (values: { email: string }) => Promise<WaitlistResult> {
  const s = useT().landing.samples.waitlist;
  return async ({ email }) => {
    await wait(800);
    if (email.startsWith('taken')) return { error: s.taken };
    return { position: 1285 };
  };
}

/** 製品を紹介するページ。ヒーロー → 機能 → 事例 → 行動を促す節。 */
function Landing(): ReactNode {
  const s = useT().landing.samples;
  return (
    <SiteLayout>
      <HeroSection
        variant="split"
        eyebrow={s.hero.eyebrow}
        title={s.hero.title}
        description={s.hero.description}
        primary={{ label: s.hero.primary, href: preview('sign-up') }}
        secondary={{ label: s.hero.secondary, href: preview('pricing') }}
        note={s.hero.note}
        media={<img src="media/photo-1.jpg" alt="" />}
      />
      <FeatureSection
        eyebrow={s.features.eyebrow}
        title={s.features.title}
        description={s.features.description}
        features={FEATURES.map((feature) => ({
          id: feature.key,
          icon: <NavIcon d={feature.icon} />,
          title: s.features.items[feature.key].title,
          description: s.features.items[feature.key].description,
          href: preview(feature.to),
        }))}
      />
      <TestimonialSection
        eyebrow={s.voices.eyebrow}
        title={s.voices.title}
        description={s.voices.description}
        logos={LOGOS.map((name) => ({ name }))}
        testimonials={VOICES.map((key) => ({
          id: key,
          quote: s.voices.items[key].quote,
          name: s.voices.items[key].name,
          role: s.voices.items[key].role,
          link: { label: s.voices.items[key].link, href: preview('article') },
        }))}
      />
      <CtaSection
        title={s.cta.title}
        description={s.cta.description}
        primary={{ label: s.cta.primary, href: preview('sign-up') }}
        secondary={{ label: s.cta.secondary, href: preview('contact') }}
        note={s.cta.note}
      />
    </SiteLayout>
  );
}

/** 公開の前のページ。ヒーローの中に、順番待ちのフォームを置く。 */
function Soon(): ReactNode {
  const s = useT().landing.samples.soon;
  const join = useJoin();
  return (
    <SiteLayout>
      <HeroSection eyebrow={s.eyebrow} title={s.title} description={s.description} note={s.note}>
        <WaitlistForm count={1284} onSubmit={join} />
      </HeroSection>
      <FeatureSection
        title={s.features.title}
        features={SOON_FEATURES.map((feature) => ({
          id: feature.key,
          icon: <NavIcon d={feature.icon} />,
          title: s.features.items[feature.key].title,
          description: s.features.items[feature.key].description,
        }))}
      />
    </SiteLayout>
  );
}

/** 順番待ちのページ。 */
function Waitlist(): ReactNode {
  const s = useT().landing.samples.waitlist;
  const join = useJoin();
  return (
    <WaitlistPage
      count={1284}
      onSubmit={join}
      done={
        <p>
          <a
            href={preview('waitlist')}
            onClick={(event) => {
              event.preventDefault();
              toast(s.share);
            }}
          >
            {s.shareLink}
          </a>
        </p>
      }
    />
  );
}

export function LandingPreview({ name }: { name: 'landing' | 'landing-soon' | 'waitlist' }): ReactNode {
  if (name === 'landing') return <Landing />;
  if (name === 'landing-soon') return <Soon />;
  return <Waitlist />;
}
