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
  poll: {
    title: '투표',
    intro:
      '`Poll`은 질문과 선택지를 보여 주고, 투표하면 같은 틀이 결과로 바뀐다. 게시물에 붙이는 설문이나, 커뮤니티에서 “다음에 무엇을 다룰지”를 묻는 곳에서 쓴다.',
    exampleTitle: '하나를 골라 투표하기',
    exampleDescription: '골라서 “투표하기”를 누르면 결과로 바뀐다. 아래는 마감된 투표(몇 개든 고를 수 있었던 것).',
    notes: [
      '투표하기 전에는 결과를 보여 주지 않는다. 표 수가 답을 한쪽으로 쏠리게 하기 때문이다. 보여 주는 것은 표의 합계뿐이다.',
      '결과는 넘긴 순서 그대로 늘어놓는다. 표가 많은 순으로 다시 정렬하면 고른 선택지의 위치가 바뀌어 놓치기 때문이다.',
      '결과는 이름·표 수·비율을 글자로 보여 준다. 막대는 장식이며, 글자 아래에 긋는다. 글자에 겹치면 비율에 따라 글자의 바탕색이 달라져 읽기 어려워지기 때문이다.',
      '자신이 투표한 선택지는 막대의 색뿐만 아니라 표시와 굵은 글씨로도 나타내고, “내가 투표한 항목”이라고 읽어 준다.',
      '투표가 보내지면 결과가 포커스를 받는다. 누른 버튼이 페이지에서 사라지기 때문이다. 보내지 못했으면 고른 선택지를 남겨 두고 이유를 보여 준다.',
      '표 수는 컴포넌트가 갖지 않는다. `onVote`로 받은 id를 서버로 보내고, 새 표 수를 `options`에 다시 넘긴다. 이미 투표한 사람에게는 `voted`를 넘겨 처음부터 결과를 보여 준다.',
      '몇 개든 고를 수 있는 투표(`multiple`)는 표의 합계가 사람 수보다 많아진다. 비율의 분모를 사람 수로 하려면 `voters`를 넘긴다.',
      '비율은 정수로 반올림하므로, 더해도 100%가 되지 않을 수 있다.',
      '마감했으면 `closed`를 넘긴다. 투표하지 않은 사람에게도 결과만 보여 준다. 마감까지 남은 시간은 `footer`에 쓴다(초 단위로 세어 가려면 `Countdown`).',
      '다시 투표하기와 투표 취소, 선택지 추가, 투표한 사람의 목록은 갖지 않는다.',
    ],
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
