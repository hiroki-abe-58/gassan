import type ja from '../ja/uiCommunity';

export default {
  lead: 'ReactionButton, Post, CommentThread는 사람이 쓴 것을 늘어놓는 곳을 위한 컴포넌트. 피드의 게시물, 글 아래의 댓글, 제품 리뷰에 달린 답글처럼 쓴 사람·날짜와 시간·본문과 그에 대한 반응을 보여 주는 곳에서 쓴다. 페이지째로 준비한 것은 템플릿의 “피드와 프로필”에 있다.',
  reaction: {
    title: '개수가 붙은 토글 버튼',
    intro:
      '`ReactionButton`은 눌러서 전환하는 버튼에 개수를 덧붙인 것. 좋아요·리포스트·북마크 아이콘을 갖는다(`kind`). 값은 사용하는 쪽이 관리하고, 눌리면 `onPressedChange`로 반대 값을 알린다.',
    exampleTitle: '좋아요·리포스트·북마크',
    exampleDescription: '누르면 상태와 개수가 바뀐다. 개수는 짧게 쓴다(1.2천).',
  },
  post: {
    title: '게시물',
    intro:
      '`Post`는 쓴 사람·날짜와 시간·본문·이미지와 답글·리포스트·좋아요·북마크를 하나로 묶는다. 버튼은 넘긴 동작만큼만 나타난다. 테두리나 바탕은 갖지 않으므로, 목록의 구분은 두는 쪽이 정한다.',
    exampleTitle: '게시물',
    exampleDescription: '좋아요와 북마크를 누를 수 있다. 오른쪽 위의 버튼으로 메뉴를 열 수 있다. 날짜와 시간은 게시물 페이지로 가는 링크.',
  },
  thread: {
    title: '댓글 스레드',
    intro:
      '`CommentThread`는 댓글과 그 답글의 트리. 답글은 원래 댓글 아래에 들여쓰기해서 늘어놓는다. 답글 버튼을 누르면 그 댓글 아래에 입력란이 열린다.',
    exampleTitle: '답글이 있는 댓글',
    exampleDescription: '“답글”로 입력란을 열어 보낼 수 있다. “답글 3개”로 접을 수 있다. “답글 2개 더 보기”로 나머지를 불러온다.',
  },
  behavior: {
    title: '설계 방침',
    body: [
      '토글 버튼은 상태를 `aria-pressed`로 전한다. 이름(“좋아요”)은 상태에 따라 바꾸지 않는다. 개수는 이름에 이어서 읽힌다(“좋아요 12”).',
      '누른 상태는 색뿐만 아니라 아이콘의 채움(리포스트는 선의 굵기)과 개수의 굵기로도 나타낸다.',
      '값은 컴포넌트가 갖지 않는다. 누른 순간에 모습을 바꾸고 싶다면, 사용하는 쪽이 먼저 값을 바꾸고, 실패하면 되돌린다.',
      '게시물은 `article`이며, 이름은 쓴 사람과 날짜·시간(“사토 아오이 5분 전”). 아바타는 장식으로 두었다(이름이 옆에 나와 있기 때문이다).',
      '날짜와 시간은 `time` 요소로, “5분 전”, “어제”처럼 쓴다. 7일보다 이전은 날짜로 쓰고, 연도가 다르면 연도도 쓴다. 절대 날짜와 시간은 `title`에 둔다.',
      '게시물 전체는 누를 수 없다. 안에 링크와 버튼이 있기 때문이다. 게시물 페이지로는 날짜와 시간의 링크로 간다.',
      '본문은 쓰인 줄바꿈 그대로 보여 준다. 긴 단어나 URL은 중간에서 줄을 바꾼다.',
      '댓글은 목록의 항목이고, 답글은 항목 안의 목록. 중첩이 그대로 답글의 관계가 된다. 들여쓰기는 3단계까지이며, 그보다 깊은 답글은 같은 위치에 늘어놓는다(`maxDepth`).',
      '답글 입력란은 열리면 포커스를 받는다. 보내졌으면 입력란을 닫고, 답글 버튼으로 포커스를 돌려준 뒤, 보냈다는 것을 읽어 준다. 보내지 못했으면 쓴 글을 남겨 두고 이유를 보여 준다.',
      '답글을 접는 버튼의 이름(“답글 3개”)은 열고 닫음에 따라 바꾸지 않는다. 열림과 닫힘은 `aria-expanded`로 전한다.',
      '삭제된 댓글은 “삭제된 댓글입니다”라고 쓰고, 답글만 남긴다.',
    ],
  },
  codeCaption: '사용법',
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
  label="댓글"
  comments={comments}
  onReply={async (parentId, text) => {
    const result = await sendReply(parentId, text);
    if (!result.ok) return { error: result.message };
  }}
  onLikeChange={(id, liked) => likeComment(id, liked)}
  onLoadReplies={(id) => loadReplies(id)}
/>

<ReactionButton label="좋아요" pressed={liked} count={count} onPressedChange={setLiked} />`,
  a11yCaption: '개수가 붙은 토글 버튼·게시물·댓글 스레드의 동작',
} satisfies typeof ja;
