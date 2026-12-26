import type ja from '../ja/community';

export default {
  lead: '动态、帖子详情和个人资料，是用来阅读别人写的内容并做出回应的页面。适合企业内部的社交平台、产品社区、学习服务的讨论区这类用户之间互相发帖的地方。放在应用外框中使用。',
  feed: {
    title: '动态',
    intro:
      '`FeedPage` 由发帖的输入框和帖子列表组成。打开之后才收到的帖子，不会擅自插入（因为正在阅读的位置会移动）。页面会显示一个告知条数的按钮，按下后再把它们加进列表。后续内容用“加载更多”按钮加载。在示例中，可以试试发帖、赞、收藏、显示新帖子和加载后续内容。',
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
    { value: 'for-you', label: '推荐' },
    { value: 'following', label: '正在关注' },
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
    { value: 'copy', label: '复制链接' },
    { value: 'report', label: '举报', tone: 'danger' },
  ]}
  onMenuSelect={(id, value) => run(id, value)}
/>`,
  },
  post: {
    title: '帖子详情',
    intro:
      '`PostDetailPage` 是 1 条帖子和它的评论。带有评论的输入框、评论串和加载后续内容的按钮。在示例中，可以试试写评论、回复、赞和加载其余的回复。',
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
    title: '个人资料',
    intro:
      '`ProfilePage` 是某个人的页面。显示顶部的封面图、头像、姓名、自我介绍、各项数字，以及这个人的帖子。传入 `onFollowChange` 会显示关注按钮，传入 `editHref` 会显示前往编辑的链接。帖子以外的内容（媒体等），放进 `children`。',
    code: `import { ProfilePage } from '@genelab/gassan';

<ProfilePage
  user={{ name: user.name, handle: user.handle, avatar: user.avatar, cover: user.cover, bio: user.bio }}
  details={[
    { label: '所在地', value: user.location },
    { label: 'Web', value: 'example.com', href: 'https://example.com' },
  ]}
  stats={[
    { label: '帖子', value: user.postCount },
    { label: '关注者', value: user.followerCount, href: \`/users/\${user.handle}/followers\` },
  ]}
  following={user.following}
  onFollowChange={(following) => follow(user.id, following)}
  posts={posts}
  hasMore={cursor !== null}
  onLoadMore={loadMore}
/>`,
  },
  behavior: {
    title: '设计思路',
    body: [
      '所有的值都由使用方保存。页面只通知“被按下了”“被提交了”，不会自己改写帖子和数字。如果想在按下赞的瞬间就改变外观，就先改值再重新传入，失败时再改回去。',
      '发帖、评论、关注都可以返回结果（返回 `{ error: \'…\' }`，或什么都不返回）。发送成功后会清空输入框，并在页面顶部的横幅中播报结果。发送失败时，会保留已写的文字并显示原因。',
      '发帖的输入框也可以用 ⌘ / Ctrl + Enter 发送。只按 Enter 不会发送（会换行）。',
      '后续内容不会随着滚动自动不停地加载。因为那样用键盘就到不了页脚，读屏时也不知道哪里是结尾。',
      '关注按钮用文字说明按下后会发生什么。关注之前的名称是“关注”。关注之后的名称是“已关注”，并把“按下即可取消关注”作为说明读出。',
      '个人资料中的姓名就是页面的标题（`h1`）。顶部的封面图和头像作为装饰处理。',
      '在帖子详情中，帖子的时间不做成链接（因为就是当前所在的页面）。',
      '页面的宽度限制在易读的宽度（42rem）以内。',
    ],
  },
  a11yCaption: '动态、帖子详情和个人资料的行为',
  samples: {
    nav: '社区',
    views: { forYou: '推荐', following: '正在关注' },
    users: { aoi: '佐藤葵', haru: '森阳斗', mio: '林美绪', ren: '小川莲' },
    posts: {
      slots: '决定把已约满的预约时段保留下来，而不移除。\n一旦移除，正要按下的时段，会在手指下变成另一个时间。',
      toast: '改成根据字数来决定轻提示显示多长时间。句子越长，停留得越久。',
      contrast: '正在试验只传入 1 个品牌色，文字与底色的对比能不能保持。无论深色还是浅色，目前都读得清。',
      release: '本周的发布中，会加入时段和预约的页面。详情请看更新日志。',
      table: '改成不按屏幕的宽度，而是按放置表格的位置的宽度来折叠表格的列。并排的 2 个表格，各自按自己的宽度改变形态。',
      birth: '出生日期的输入框，最好不要让人用日历来选。比起翻回几十年前的月份，直接输入数字更快。',
      fresh1: '用时段上方的一行文字来传达空位的数量，这一点很好。读屏时也能最先知道。',
      fresh2: '忘了加上“换了日期就取消时间”，结果带着没有空位的时间也能提交。已经修好了。',
      old1: '改成按文节来决定换行之后，标题不再在词的中间断开了。',
      old2: '数了数模态框的关闭方式，一共有 4 种。保留哪几种，由窗口的种类决定。',
    },
    imageAlt: '分形图案',
    menu: { copy: '复制链接', mute: '隐藏此人', report: '举报' },
    copied: '已复制链接',
    muted: '已隐藏',
    reported: '已收到举报',
    comments: {
      question: '画删除线，是为了不只依赖颜色吗？',
      answer: '是的。只用浅色的话，有些人很难分辨。',
      thanks: '原来如此。读屏时会怎么读呢？',
      more1: '因为是单选按钮，所以会读作“不可选”。',
      more2: '空位的数量，会先由时段上方的一行文字读出来。',
      agree: '时段不会移动，按错的情况少了，帮了大忙。',
      kept: '对已删除评论的回复，会原样保留。',
    },
    author: '作者',
    commentMenu: { copy: '复制链接', report: '举报' },
    profile: {
      bio: '设计工程师。负责表单和预约相关的设计。\n把在制作过程中弄明白的事写下来。',
      details: { location: '所在地', locationValue: '东京', web: 'Web', joined: '加入时间', joinedValue: '2024年4月' },
      stats: { posts: '帖子', following: '正在关注', followers: '关注者' },
      views: { posts: '帖子', media: '媒体' },
      pinned: '置顶',
      mediaEmpty: '还没有媒体',
      message: '发消息',
      messageSent: '本示例中没有消息的界面',
    },
  },
} satisfies typeof ja;
