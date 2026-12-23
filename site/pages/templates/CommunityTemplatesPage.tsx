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

const IDS = ['P-57', 'P-58', 'P-59'];

export function CommunityTemplatesPage({ rest }: PageProps): ReactNode {
  const { nav, community: t } = useT();
  return (
    <ComponentPage
      path="/templates/community"
      rest={rest}
      title={nav.pages.templatesCommunity}
      lead={t.lead}
      eyebrow={nav.sections.templates}
      ids={IDS}
      overview={() => (
        <>
          <Section id="feed" title={t.feed.title} intro={md(t.feed.intro)}>
            <TemplateFrame title={t.feed.title} height={900} variants={[{ name: 'app-feed', label: t.feed.title }]} />
            <CodeBlock lang="tsx" code={t.feed.code} />
          </Section>
          <Section id="post" title={t.post.title} intro={md(t.post.intro)}>
            <TemplateFrame title={t.post.title} height={900} variants={[{ name: 'app-post', label: t.post.title }]} />
            <CodeBlock lang="tsx" code={t.post.code} />
          </Section>
          <Section id="profile" title={t.profile.title} intro={md(t.profile.intro)}>
            <TemplateFrame title={t.profile.title} height={900} variants={[{ name: 'app-profile', label: t.profile.title }]} />
            <CodeBlock lang="tsx" code={t.profile.code} />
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
          <ApiTable name="FeedPageProps" title="FeedPage" />
          <ApiTable name="CommunityPost" />
          <ApiTable name="PostHandlers" />
          <ApiTable name="CommunityView" />
          <ApiTable name="PostDetailPageProps" title="PostDetailPage" />
          <ApiTable name="ProfilePageProps" title="ProfilePage" />
          <ApiTable name="ProfileUser" />
          <ApiTable name="ProfileDetail" />
          <ApiTable name="ProfileStat" />
        </>
      )}
      a11y={() => <SpecTable ids={[...IDS, 'U-56', 'U-57', 'U-58']} caption={t.a11yCaption} />}
    />
  );
}
