import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';
import { TemplateFrame } from '../../ui/TemplateFrame';

const IDS = ['P-60', 'P-61', 'P-62', 'P-63', 'P-64'];

export function LandingTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, landing: t } = useT();
  return (
    <ComponentPage
      path="/templates/landing"
      rest={rest}
      title={nav.pages.templatesLanding}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="sections" title={t.sections.title} intro={md(t.sections.intro)}>
            <TemplateFrame title={t.sections.title} height={900} variants={[{ name: 'landing', label: t.sections.title }]} />
            <CodeBlock lang="tsx" code={t.sections.code} />
          </Section>
          <Section id="soon" title={t.soon.title} intro={md(t.soon.intro)}>
            <TemplateFrame title={t.soon.title} height={900} variants={[{ name: 'landing-soon', label: t.soon.title }]} />
            <CodeBlock lang="tsx" code={t.soon.code} />
          </Section>
          <Section id="waitlist" title={t.waitlist.title} intro={md(t.waitlist.intro)}>
            <TemplateFrame title={t.waitlist.title} height={720} variants={[{ name: 'waitlist', label: t.waitlist.title }]} />
            <CodeBlock lang="tsx" code={t.waitlist.code} />
          </Section>
          <Section id="behavior" title={t.behavior.title}>
            <Prose>
              <Paras items={t.behavior.body} />
            </Prose>
          </Section>
        </>
      )}
      api={() => (
        <>
          <ApiTable name="HeroSectionProps" title="HeroSection" />
          <ApiTable name="LandingAction" />
          <ApiTable name="LandingSectionProps" />
          <ApiTable name="FeatureSectionProps" title="FeatureSection" />
          <ApiTable name="LandingFeature" />
          <ApiTable name="TestimonialSectionProps" title="TestimonialSection" />
          <ApiTable name="Testimonial" />
          <ApiTable name="LandingLogo" />
          <ApiTable name="CtaSectionProps" title="CtaSection" />
          <ApiTable name="WaitlistFormProps" title="WaitlistForm" />
          <ApiTable name="WaitlistPageProps" title="WaitlistPage" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
