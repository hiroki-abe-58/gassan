import type ja from '../ja/uiCommunity';

export default {
  lead: 'ReactionButton, Post and CommentThread are components for places that list what people have written. Use them where you show the author, the date and the text, and the reactions to it, such as posts in a feed, comments below an article and replies to a product review. Ready-made pages are under “Feed and profile” in the templates.',
  reaction: {
    title: 'Toggle button with a count',
    intro:
      '`ReactionButton` is a button pressed to toggle, with a count beside it. It has icons for like, repost and bookmark (`kind`). The value is held by your app; when the button is pressed, `onPressedChange` tells you the opposite value.',
    exampleTitle: 'Like, repost and bookmark',
    exampleDescription: 'Press one, and its state and count change. The count is written short (1.2K).',
  },
  post: {
    title: 'Post',
    intro:
      '`Post` brings the author, the date, the text and an image together with reply, repost, like and bookmark. A button appears only for each handler you pass. It has no border or background of its own, so the separators in a list are decided by where you place it.',
    exampleTitle: 'A post',
    exampleDescription: 'You can press like and bookmark. The button at the top right opens a menu. The date is a link to the page of the post.',
  },
  thread: {
    title: 'Comment thread',
    intro:
      '`CommentThread` is a tree of comments and their replies. Replies are listed below the comment they answer, indented. The reply button opens a box below that comment.',
    exampleTitle: 'Comments with replies',
    exampleDescription: '“Reply” opens a box you can send from. “3 replies” folds them. “Show more replies” loads the rest.',
  },
  poll: {
    title: 'Poll',
    intro:
      '`Poll` shows a question and its options, and once you vote, the same box switches to the results. Use it for a poll attached to a post, or where a community is asked “what to cover next”.',
    exampleTitle: 'Choose one and vote',
    exampleDescription: 'Choose one and press “Vote”, and it switches to the results. Below it is a closed poll (one where any number of options could be chosen).',
    notes: [
      'The results are not shown before you vote, because the vote counts would sway the answers. Only the total number of votes is shown.',
      'The results are listed in the order you pass them. Sorted by the number of votes, the option you chose would move and you would lose sight of it.',
      'The results give the name, the number of votes and the percentage as text. The bar is decorative and is drawn below the text. Laid over the text, it would change the background color behind the text depending on the percentage, and make it hard to read.',
      'The option you voted for is shown not by the color of the bar alone, but also by a mark and bold text, and it is read out as “Your vote”.',
      'When the vote is sent, the results take focus, because the button that was pressed disappears from the page. If it could not be sent, the chosen option is kept and the reason is shown.',
      'The component does not hold the vote counts. Send the id you receive in `onVote` to your server, and pass the new counts back in `options`. For someone who has already voted, pass `voted` to show the results from the start.',
      'In a poll where any number of options can be chosen (`multiple`), the votes add up to more than the number of people. To make the number of people the denominator of the percentages, pass `voters`.',
      'Percentages are rounded to whole numbers, so they may not add up to 100%.',
      'When the poll has closed, pass `closed`. Even people who have not voted are shown only the results. Write the time left until it closes in `footer` (use `Countdown` to tick the seconds).',
      'Changing or withdrawing a vote, adding options and a list of who voted are not included.',
    ],
  },
  behavior: {
    title: 'Design decisions',
    body: [
      'A toggle button conveys its state with `aria-pressed`. Its name (“Like”) does not change with the state. The count is read after the name (“Like 12”).',
      'The pressed state is shown not by color alone, but also by the fill of the icon (the stroke weight for repost) and the weight of the count.',
      'The components do not hold the values. To change the look the moment a button is pressed, your app changes the value first and puts it back if it fails.',
      'A post is an `article`, and its name is the author and the date (“Aoi Sato 5 minutes ago”). The avatar is decorative (the name is shown beside it).',
      'The date is a `time` element, written like “5 minutes ago” or “yesterday”. Older than 7 days, it becomes a date, and the year is written too when it differs. The absolute date and time is kept in `title`.',
      'The whole post cannot be pressed, because there are links and buttons inside it. The link on the date goes to the page of the post.',
      'The text is shown with its line breaks as written. Long words and URLs break in the middle.',
      'A comment is a list item, and its replies are a list inside the item. The nesting is the reply relationship as it is. Indentation goes up to 3 levels, and deeper replies line up at the same position (`maxDepth`).',
      'The reply box takes focus when it opens. On success, the box closes, focus returns to the reply button, and the sending is announced. On failure, the text that was written is kept and the reason is shown.',
      'The name of the button that folds replies (“3 replies”) does not change when it opens or closes. Open and closed are conveyed with `aria-expanded`.',
      'A deleted comment says “This comment was deleted”, and only its replies are kept.',
    ],
  },
  codeCaption: 'Usage',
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
  label="Comments"
  comments={comments}
  onReply={async (parentId, text) => {
    const result = await sendReply(parentId, text);
    if (!result.ok) return { error: result.message };
  }}
  onLikeChange={(id, liked) => likeComment(id, liked)}
  onLoadReplies={(id) => loadReplies(id)}
/>

<ReactionButton label="Like" pressed={liked} count={count} onPressedChange={setLiked} />`,
  a11yCaption: 'How the toggle button with a count, the post and the comment thread behave',
} satisfies typeof ja;
