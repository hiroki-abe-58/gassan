import type ja from '../ja/community';

export default {
  lead: '피드·게시물 상세·프로필은 사람이 쓴 것을 읽고 반응하기 위한 페이지. 사내 SNS, 제품 커뮤니티, 학습 서비스의 게시판처럼 사용자끼리 글을 주고받는 곳에서 쓴다. 앱 셸 안에 둔다.',
  feed: {
    title: '피드',
    intro:
      '`FeedPage`는 게시물 입력란과 게시물 목록. 연 뒤에 도착한 게시물은 멋대로 끼워 넣지 않는다(읽고 있던 곳이 움직이기 때문이다). 개수를 알리는 버튼을 보여 주므로, 눌리면 목록에 더한다. 다음 게시물은 “더 불러오기” 버튼으로 불러온다. 견본에서는 게시하기·좋아요·북마크·새 게시물 보기·다음 게시물 불러오기를 시험해 볼 수 있다.',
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
    { value: 'for-you', label: '추천' },
    { value: 'following', label: '팔로잉' },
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
    { value: 'copy', label: '링크 복사' },
    { value: 'report', label: '신고하기', tone: 'danger' },
  ]}
  onMenuSelect={(id, value) => run(id, value)}
/>`,
  },
  post: {
    title: '게시물 상세',
    intro:
      '`PostDetailPage`는 게시물 하나와 그 댓글. 댓글 입력란·스레드·더 불러오는 버튼을 갖는다. 견본에서는 댓글 쓰기·답글 달기·좋아요·나머지 답글 불러오기를 시험해 볼 수 있다.',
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
    title: '프로필',
    intro:
      '`ProfilePage`는 사람의 페이지. 위쪽의 커버 이미지·아바타·이름·자기소개·수치와 그 사람의 게시물을 보여 준다. `onFollowChange`를 넘기면 팔로우 버튼이, `editHref`를 넘기면 편집으로 가는 링크가 나타난다. 게시물이 아닌 내용(미디어 등)은 `children`에 넣는다.',
    code: `import { ProfilePage } from '@genelab/gassan';

<ProfilePage
  user={{ name: user.name, handle: user.handle, avatar: user.avatar, cover: user.cover, bio: user.bio }}
  details={[
    { label: '위치', value: user.location },
    { label: 'Web', value: 'example.com', href: 'https://example.com' },
  ]}
  stats={[
    { label: '게시물', value: user.postCount },
    { label: '팔로워', value: user.followerCount, href: \`/users/\${user.handle}/followers\` },
  ]}
  following={user.following}
  onFollowChange={(following) => follow(user.id, following)}
  posts={posts}
  hasMore={cursor !== null}
  onLoadMore={loadMore}
/>`,
  },
  behavior: {
    title: '설계 방침',
    body: [
      '값은 모두 사용하는 쪽이 관리한다. 페이지는 “눌렸다”, “보냈다”를 알릴 뿐, 게시물이나 개수를 스스로 바꿔 쓰지 않는다. 좋아요를 누른 순간에 모습을 바꾸고 싶다면, 먼저 값을 바꿔서 다시 넘기고, 실패하면 되돌린다.',
      '게시하기·댓글 달기·팔로우하기는 결과를 돌려줄 수 있다(`{ error: \'…\' }`를 돌려주거나, 아무것도 돌려주지 않는다). 보내졌으면 입력란을 비우고, 결과를 페이지 위쪽의 배너로 읽어 준다. 보내지 못했으면 쓴 글을 남겨 두고 이유를 보여 준다.',
      '게시물 입력란은 ⌘ / Ctrl + Enter로도 보낼 수 있다. Enter만으로는 보내지 않는다(줄바꿈이 된다).',
      '다음 게시물을 스크롤에 맞춰 멋대로 계속 불러오지 않는다. 키보드로 푸터까지 갈 수 없게 되고, 스크린 리더로는 끝을 알 수 없게 되기 때문이다.',
      '팔로우 버튼은 누르면 일어나는 일을 말로 전한다. 팔로우하기 전의 이름은 “팔로우”. 한 뒤의 이름은 “팔로잉”이며, “누르면 팔로우를 취소합니다”를 설명으로 읽게 한다.',
      '프로필의 이름이 페이지의 제목(`h1`). 위쪽의 커버 이미지와 아바타는 장식으로 두었다.',
      '게시물 상세에서는 게시물의 날짜와 시간을 링크로 만들지 않는다(지금 있는 페이지이기 때문이다).',
      '페이지의 너비는 읽기 편한 너비(42rem)까지로 해 두었다.',
    ],
  },
  a11yCaption: '피드·게시물 상세·프로필의 동작',
  samples: {
    nav: '커뮤니티',
    views: { forYou: '추천', following: '팔로잉' },
    users: { aoi: '사토 아오이', haru: '모리 하루토', mio: '하야시 미오', ren: '오가와 렌' },
    posts: {
      slots: '예약 슬롯을, 차더라도 지우지 않고 남겨 두기로 했다.\n지우면 누르려던 슬롯이 손가락 아래에서 다른 시간으로 바뀐다.',
      toast: '토스트를 표시해 둘 시간을 글자 수로 정하도록 했다. 긴 문장일수록 오래 남는다.',
      contrast: '브랜드 색 하나만 넘겨도 글자와 바탕의 차이가 유지되는지 시험하고 있다. 어두운 색이든 밝은 색이든 지금까지는 읽을 수 있다.',
      release: '이번 주 릴리스에 시간 슬롯과 예약 페이지가 들어갑니다. 자세한 내용은 업데이트 내역에서 확인하세요.',
      table: '표의 열을 화면의 너비가 아니라 표를 둔 곳의 너비에 맞춰 접도록 했다. 나란히 놓은 두 표가 각자 자신의 너비에 따라 모양을 바꾼다.',
      birth: '생년월일 입력란은 캘린더로 고르게 하지 않는 편이 좋다. 수십 년 전의 달까지 거슬러 올라가는 것보다 숫자를 입력하는 편이 빠르다.',
      fresh1: '예약 가능한 시간의 수를 슬롯 위의 한 줄로 알리는 것이 좋았다. 읽어 줄 때도 가장 먼저 알 수 있다.',
      fresh2: '날짜를 바꾸면 시간 선택을 푸는 처리를 빠뜨려서, 비어 있지 않은 시간인 채로 제출되어 버렸다. 고쳤다.',
      old1: '줄바꿈을 문절로 정하도록 했더니 제목이 단어 중간에서 끊기지 않게 되었다.',
      old2: '모달을 닫는 방법을 세어 보니 네 가지였다. 어느 것을 남길지는 창의 종류로 정해진다.',
    },
    imageAlt: '프랙털 무늬',
    menu: { copy: '링크 복사', mute: '이 사용자 뮤트하기', report: '신고하기' },
    copied: '링크를 복사했습니다',
    muted: '뮤트했습니다',
    reported: '신고를 접수했습니다',
    comments: {
      question: '취소선을 긋는 것은 색에만 기대지 않기 위해서인가요?',
      answer: '맞습니다. 옅은 색만으로는 구별하기 어려운 사람이 있습니다.',
      thanks: '그렇군요. 스크린 리더에서는 어떻게 읽히나요?',
      more1: '라디오 버튼이라서 “선택할 수 없음”으로 읽힙니다.',
      more2: '예약 가능한 시간의 수는 슬롯 위의 한 줄에서 먼저 읽힙니다.',
      agree: '슬롯이 움직이지 않으니 잘못 누르는 일이 줄어서 좋습니다.',
      kept: '삭제된 댓글에 달린 답글은 그대로 남습니다.',
    },
    author: '작성자',
    commentMenu: { copy: '링크 복사', report: '신고하기' },
    profile: {
      bio: '디자인 엔지니어. 폼과 예약 관련 설계를 맡고 있다.\n만들면서 알게 된 것을 쓴다.',
      details: { location: '위치', locationValue: '도쿄', web: 'Web', joined: '가입일', joinedValue: '2024년 4월' },
      stats: { posts: '게시물', following: '팔로잉', followers: '팔로워' },
      views: { posts: '게시물', media: '미디어' },
      pinned: '고정',
      mediaEmpty: '아직 미디어가 없습니다',
      message: '메시지 보내기',
      messageSent: '메시지 화면은 이 견본에 없습니다',
    },
  },
} satisfies typeof ja;
