import type ja from '../ja/community';

export default {
  lead: 'A feed, a post detail page and a profile. Pages for reading what people have written and reacting to it. Use them where users write to each other, such as an internal social network, a product community or the forum of a learning service. Place them inside the app shell.',
  feed: {
    title: 'Feed',
    intro:
      '`FeedPage` is a compose box and a list of posts. Posts that arrive after the page was opened are not inserted on their own (the place being read would move). A button says how many there are instead; add them to the list when it is pressed. The rest is loaded with the “Load more” button. In the sample, you can try posting, liking, bookmarking, showing new posts and loading more.',
    code: `import { FeedPage } from '@genelab/gassan';

<FeedPage
  currentUser={me}
  maxLength={280}
  onPost={async (text) => {
    const result = await createPost(text);
    if (!result.ok) return { error: result.message };
    setPosts((posts) => [result.post, ...posts]);
  }}
  views={[
    { value: 'for-you', label: 'For you' },
    { value: 'following', label: 'Following' },
  ]}
  view={view}
  onViewChange={setView}
  newCount={pending.length}
  onShowNew={showPending}
  posts={posts}
  hasMore={cursor !== null}
  onLoadMore={loadMore}
  onLikeChange={(id, liked) => like(id, liked)}
  onBookmarkChange={(id, bookmarked) => bookmark(id, bookmarked)}
  menuFor={(post) => [
    { value: 'copy', label: 'Copy link' },
    { value: 'report', label: 'Report', tone: 'danger' },
  ]}
  onMenuSelect={(id, value) => run(id, value)}
/>`,
  },
  post: {
    title: 'Post detail',
    intro:
      '`PostDetailPage` is one post and its comments. It has the comment box, the thread and the button for loading more. In the sample, you can try writing a comment, replying, liking and loading the remaining replies.',
    code: `import { PostDetailPage } from '@genelab/gassan';

<PostDetailPage
  backHref="/feed"
  post={post}
  comments={comments}
  commentCount={post.replyCount}
  currentUser={me}
  onComment={(text) => sendComment(post.id, text)}
  onReply={(parentId, text) => sendReply(parentId, text)}
  onCommentLikeChange={(id, liked) => likeComment(id, liked)}
  onLoadReplies={(id) => loadReplies(id)}
  onLikeChange={(id, liked) => like(id, liked)}
/>`,
  },
  profile: {
    title: 'Profile',
    intro:
      '`ProfilePage` is the page of a person. It shows the cover image, the avatar, the name, the bio and the counts, and that person’s posts. Pass `onFollowChange`, and the follow button appears; pass `editHref`, and the link to editing appears. Views that are not posts (media, for example) go in `children`.',
    code: `import { ProfilePage } from '@genelab/gassan';

<ProfilePage
  user={{ name: user.name, handle: user.handle, avatar: user.avatar, cover: user.cover, bio: user.bio }}
  details={[
    { label: 'Location', value: user.location },
    { label: 'Web', value: 'example.com', href: 'https://example.com' },
  ]}
  stats={[
    { label: 'Posts', value: user.postCount },
    { label: 'Followers', value: user.followerCount, href: \`/users/\${user.handle}/followers\` },
  ]}
  following={user.following}
  onFollowChange={(following) => follow(user.id, following)}
  posts={posts}
  hasMore={cursor !== null}
  onLoadMore={loadMore}
/>`,
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'Every value is held by your app. The pages only tell you “pressed” and “sent”; they do not rewrite the posts or the counts themselves. To change the look the moment a like is pressed, change the value first and pass it again, and put it back if it fails.',
      'Posting, commenting and following can return a result (`{ error: \'…\' }`, or nothing). On success, the box is cleared and the result is announced in the banner at the top of the page. On failure, the text that was written is kept and the reason is shown.',
      'The compose box also sends with ⌘ / Ctrl + Enter. Enter alone does not send (it starts a new line).',
      'More posts are not loaded endlessly on scroll. With a keyboard, the footer could no longer be reached, and with a screen reader, there would be no telling where the list ends.',
      'The follow button says in words what pressing it does. Before following, its name is “Follow”. After, its name is “Following”, and “Press to unfollow” is read as its description.',
      'The name on the profile is the heading of the page (`h1`). The cover image and the avatar are decorative.',
      'On the post detail page, the date of the post is not a link (it is the page you are on).',
      'The width of the page is kept to a readable width (42rem).',
    ],
  },
  a11yCaption: 'How the feed, the post detail page and the profile behave',
  samples: {
    nav: 'Community',
    views: { forYou: 'For you', following: 'Following' },
    users: { aoi: 'Aoi Sato', haru: 'Haruto Mori', mio: 'Mio Hayashi', ren: 'Ren Ogawa' },
    posts: {
      slots: 'We decided to keep booking slots in place even when they are taken.\nRemove them, and the slot you were about to press turns into a different time under your finger.',
      toast: 'The time a toast stays up is now decided from the number of characters. The longer the text, the longer it stays.',
      contrast: 'Trying out whether passing a single brand color keeps the contrast between the text and the background. With dark colors and light colors alike, it is readable so far.',
      release: 'This week’s release includes time slots and the booking pages. See the changelog for details.',
      table: 'Table columns now fold by the width of the place where the table is put, not the width of the screen. Two tables side by side each change shape at their own width.',
      birth: 'A date of birth field should not make people pick from a calendar. Typing the digits is faster than going back to a month decades ago.',
      fresh1: 'Giving the number of open slots in a single line above the slots worked well. A screen reader gets it first, too.',
      fresh2: 'I forgot to clear the time when the day changes, so a time that was not open could still be submitted. Fixed.',
      old1: 'Now that line breaks are decided by phrase, titles no longer break in the middle of a word.',
      old2: 'I counted the ways to close a modal, and there were 4. Which ones to keep depends on the kind of modal.',
    },
    imageAlt: 'A fractal pattern',
    menu: { copy: 'Copy link', mute: 'Mute this person', report: 'Report' },
    copied: 'Link copied',
    muted: 'Muted',
    reported: 'Report received',
    comments: {
      question: 'Is the strikethrough there so that it does not depend on color alone?',
      answer: 'Yes. With a paler color alone, some people find them hard to tell apart.',
      thanks: 'I see. How is it read by a screen reader?',
      more1: 'They are radio buttons, so it is read as “unavailable”.',
      more2: 'The number of open slots is read first, in a single line above the slots.',
      agree: 'Slots that do not move mean fewer wrong presses, which helps.',
      kept: 'Replies to a deleted comment stay as they are.',
    },
    author: 'Author',
    commentMenu: { copy: 'Copy link', report: 'Report' },
    profile: {
      bio: 'Design engineer. Works on the design of forms and booking.\nWrites about what was learned while building.',
      details: { location: 'Location', locationValue: 'Tokyo', web: 'Web', joined: 'Joined', joinedValue: 'April 2024' },
      stats: { posts: 'Posts', following: 'Following', followers: 'Followers' },
      views: { posts: 'Posts', media: 'Media' },
      pinned: 'Pinned',
      mediaEmpty: 'No media yet',
      message: 'Send a message',
      messageSent: 'This sample has no message screen',
    },
  },
} satisfies typeof ja;
