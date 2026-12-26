import type { ReactNode } from 'react';

import type { PageProps } from '../../routes';
import CommentThreadBasic from '../../demos/CommentThreadBasic';
import commentThreadBasicSource from '../../demos/CommentThreadBasic.tsx?raw';
import PollBasic from '../../demos/PollBasic';
import pollBasicSource from '../../demos/PollBasic.tsx?raw';
import PostBasic from '../../demos/PostBasic';
import postBasicSource from '../../demos/PostBasic.tsx?raw';
import ReactionButtonsBasic from '../../demos/ReactionButtonsBasic';
import reactionButtonsBasicSource from '../../demos/ReactionButtonsBasic.tsx?raw';
import { useT } from '../../i18n';
import { ApiTable } from '../../ui/ApiTable';
import { CodeBlock } from '../../ui/Code';
import { ComponentPage } from '../../ui/ComponentPage';
import { Example } from '../../ui/Example';
import { Paras, md } from '../../ui/Markdown';
import { Prose, Section } from '../../ui/Page';
import { SpecTable } from '../../ui/Spec';

const IDS = ['U-56', 'U-57', 'U-58', 'U-84'];

export function UiCommunityPage({ rest }: PageProps): ReactNode {
  const { nav, uiCommunity: t } = useT();
  return (
    <ComponentPage
      path="/ui/community"
      rest={rest}
      title={nav.pages.uiCommunity}
      lead={t.lead}
      eyebrow={nav.sections.ui}
      ids={IDS}
      overview={() => (
        <>
          <Section id="reaction" title={t.reaction.title} intro={md(t.reaction.intro)}>
            <Example title={t.reaction.exampleTitle} description={t.reaction.exampleDescription} code={reactionButtonsBasicSource} demo="reactionButtonsBasic">
              <ReactionButtonsBasic />
            </Example>
          </Section>

          <Section id="post" title={t.post.title} intro={md(t.post.intro)}>
            <Example title={t.post.exampleTitle} description={t.post.exampleDescription} code={postBasicSource} demo="postBasic">
              <PostBasic />
            </Example>
          </Section>

          <Section id="thread" title={t.thread.title} intro={md(t.thread.intro)}>
            <Example title={t.thread.exampleTitle} description={t.thread.exampleDescription} code={commentThreadBasicSource} demo="commentThreadBasic">
              <CommentThreadBasic />
            </Example>
          </Section>

          <Section id="poll" title={t.poll.title} intro={md(t.poll.intro)}>
            <Example title={t.poll.exampleTitle} description={t.poll.exampleDescription} code={pollBasicSource} demo="pollBasic">
              <PollBasic />
            </Example>
            <Prose>
              <Paras items={t.poll.notes} />
            </Prose>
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
          <ApiTable name="ReactionButtonProps" title="ReactionButton" />
          <ApiTable name="PostProps" title="Post" />
          <ApiTable name="PostAuthor" />
          <ApiTable name="PostImage" />
          <ApiTable name="CommentThreadProps" title="CommentThread" />
          <ApiTable name="ThreadComment" />
          <ApiTable name="PollProps" title="Poll" />
          <ApiTable name="PollOption" />
        </>
      )}
      a11y={() => <SpecTable ids={IDS} caption={t.a11yCaption} />}
    />
  );
}
