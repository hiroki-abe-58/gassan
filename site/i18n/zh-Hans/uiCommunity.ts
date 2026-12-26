import type ja from '../ja/uiCommunity';

export default {
  lead: 'ReactionButton、Post 和 CommentThread 是用于排列别人所写内容的组件。适合动态中的帖子、文章下方的评论、对产品评价的回复这类展示作者、时间、正文以及对它的回应的地方。整页做好的版本，在模板的“动态与个人资料”中。',
  reaction: {
    title: '带数字的切换按钮',
    intro:
      '`ReactionButton` 是在按下切换的按钮上附带数字的组件。带有赞、转发、收藏的图标（`kind`）。值由使用方保存，按下后通过 `onPressedChange` 通知相反的值。',
    exampleTitle: '赞、转发、收藏',
    exampleDescription: '按下后，状态和数字会改变。数字用简短的写法（1.2万）。',
  },
  post: {
    title: '帖子',
    intro:
      '`Post` 把作者、时间、正文、图片，以及回复、转发、赞、收藏归拢为一体。按钮只显示传入了操作的那几个。它不带边框和底色，所以列表中的分隔由放置它的一方决定。',
    exampleTitle: '帖子',
    exampleDescription: '可以按赞和收藏。从右上角的按钮可以打开菜单。时间是指向帖子页面的链接。',
  },
  thread: {
    title: '评论串',
    intro:
      '`CommentThread` 是评论及其回复组成的树。回复缩进排列在原评论的下方。按下回复按钮，会在该评论的下方打开输入框。',
    exampleTitle: '带回复的评论',
    exampleDescription: '用“回复”打开输入框并发送。用“3 条回复”可以收起。用“查看另外 2 条回复”加载其余的回复。',
  },
  poll: {
    title: '投票',
    intro:
      '`Poll` 给出问题和选项，投票之后，同一个容器会切换为结果。适合用在帖子附带的问卷，或在社区里询问“接下来讲什么”的地方。',
    exampleTitle: '选一项投票',
    exampleDescription: '选好后按下“投票”，就会切换为结果。下面是一个已结束的投票（当时可以多选）。',
    notes: [
      '投票之前不显示结果。因为票数会左右人们的回答。显示的只有总票数。',
      '结果按传入的顺序排列。因为如果按票数从多到少重新排序，选中的选项会换位置，就找不到了。',
      '结果用文字写出名称、票数和占比。横条是装饰，画在文字的下方。因为如果叠在文字上，文字的底色会随占比而变，变得难读。',
      '自己投过的选项，不只靠横条的颜色，还用标记和粗体字来标示，并读出“你投的选项”。',
      '投票发送成功后，结果会获得焦点。因为按下的按钮会从页面上消失。发送失败时，会保留选中的选项并显示原因。',
      '组件不保存票数。把 `onVote` 收到的 id 发送给服务器，再把新的票数重新传给 `options`。对已经投过票的人，传入 `voted`，一开始就显示结果。',
      '可多选的投票（`multiple`），总票数会多于人数。如果要用人数作为占比的分母，就传入 `voters`。',
      '占比会取整为整数，所以加起来有时不是 100%。',
      '投票结束后传入 `closed`。对没有投票的人，也只显示结果。距离结束还剩多久，写在 `footer` 里（要按秒跳动的话用 `Countdown`）。',
      '不提供重新投票和撤销投票、添加选项，以及谁投了票的名单。',
    ],
  },
  behavior: {
    title: '设计思路',
    body: [
      '切换按钮通过 `aria-pressed` 传达状态。名称（“赞”）不随状态改变。数字会接在名称之后读出（“赞 12”）。',
      '按下的状态，不只靠颜色，还用图标的填充（转发是线条的粗细）和数字的字重来标示。',
      '组件不保存值。如果想在按下的瞬间就改变外观，由使用方先改值，失败时再改回去。',
      '帖子是 `article`，名称是作者和时间（“佐藤葵 5分钟前”）。头像作为装饰处理（因为姓名就显示在旁边）。',
      '时间用 `time` 元素，写成“5分钟前”“昨天”这样。7 天以前的写成日期，年份不同时还会写上年份。绝对的日期和时间放在 `title` 中。',
      '帖子整体不能按。因为里面有链接和按钮。要前往帖子的页面，通过时间的链接。',
      '正文按书写时的换行原样显示。较长的单词和 URL 会在中间折行。',
      '评论是列表的项目，回复是项目中的列表。嵌套关系直接就是回复关系。缩进最多 3 层，更深的回复排在同一位置（`maxDepth`）。',
      '回复的输入框打开后会获得焦点。发送成功后关闭输入框，把焦点移回回复按钮，并播报已发送。发送失败时，会保留已写的文字并显示原因。',
      '收起回复的按钮的名称（“3 条回复”）不随展开和收起而改变。展开和收起通过 `aria-expanded` 传达。',
      '已删除的评论，会写成“该评论已删除”，只保留回复。',
    ],
  },
  codeCaption: '用法',
  code: `import { CommentThread, Post, ReactionButton } from '@genelab/gassan';

<Post
  author={{ name: post.author.name, handle: post.author.handle, href: \`/users/\${post.author.handle}\` }}
  date={post.createdAt}
  href={\`/posts/\${post.id}\`}
  replyHref={\`/posts/\${post.id}\`}
  replyCount={post.replyCount}
  liked={post.liked}
  likeCount={post.likeCount}
  onLikeChange={(liked) => like(post.id, liked)}
>
  {post.text}
</Post>

<CommentThread
  label="评论"
  comments={comments}
  onReply={async (parentId, text) => {
    const result = await sendReply(parentId, text);
    if (!result.ok) return { error: result.message };
  }}
  onLikeChange={(id, liked) => likeComment(id, liked)}
  onLoadReplies={(id) => loadReplies(id)}
/>

<ReactionButton label="赞" pressed={liked} count={count} onPressedChange={setLiked} />`,
  a11yCaption: '带数字的切换按钮、帖子和评论串的行为',
} satisfies typeof ja;
