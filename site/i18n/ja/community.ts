export default {
  lead: 'フィード・投稿の詳細・プロフィールは、人が書いたものを読んで、反応するためのページ。社内の SNS、製品のコミュニティ、学習サービスの掲示板のように、利用者どうしが書き合う所で使う。アプリの枠の中に置く。',
  feed: {
    title: 'フィード',
    intro:
      '`FeedPage` は、投稿の欄と、投稿の一覧。開いた後に届いた投稿は、勝手に差し込まない（読んでいる所が動くため）。数を知らせるボタンを出すので、押されたら一覧に足す。続きは「さらに読み込む」のボタンで読み込む。見本では、投稿する・いいね・ブックマーク・新しい投稿の表示・続きの読み込みを試せる。',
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
    { value: 'for-you', label: 'おすすめ' },
    { value: 'following', label: 'フォロー中' },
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
    { value: 'copy', label: 'リンクをコピー' },
    { value: 'report', label: '報告する', tone: 'danger' },
  ]}
  onMenuSelect={(id, value) => run(id, value)}
/>`,
  },
  post: {
    title: '投稿の詳細',
    intro:
      '`PostDetailPage` は、投稿 1 つと、そのコメント。コメントの欄・スレッド・続きのボタンを持つ。見本では、コメントを書く・返信する・いいね・残りの返信の読み込みを試せる。',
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
    title: 'プロフィール',
    intro:
      '`ProfilePage` は、人のページ。上の帯の絵・アバター・名前・自己紹介・数と、その人の投稿を出す。`onFollowChange` を渡すとフォローのボタンが、`editHref` を渡すと編集へのリンクが出る。投稿ではない表示（メディアなど）は、`children` に入れる。',
    code: `import { ProfilePage } from '@genelab/gassan';

<ProfilePage
  user={{ name: user.name, handle: user.handle, avatar: user.avatar, cover: user.cover, bio: user.bio }}
  details={[
    { label: '場所', value: user.location },
    { label: 'Web', value: 'example.com', href: 'https://example.com' },
  ]}
  stats={[
    { label: '投稿', value: user.postCount },
    { label: 'フォロワー', value: user.followerCount, href: \`/users/\${user.handle}/followers\` },
  ]}
  following={user.following}
  onFollowChange={(following) => follow(user.id, following)}
  posts={posts}
  hasMore={cursor !== null}
  onLoadMore={loadMore}
/>`,
  },
  behavior: {
    title: '作りの考え方',
    body: [
      '値は、どれも利用側が持つ。ページは「押された」「送られた」を知らせるだけで、投稿や数を自分では書き替えない。いいねを押した瞬間に見た目を替えたいなら、先に値を替えて渡し直し、失敗したら戻す。',
      '投稿する・コメントする・フォローするは、結果を返せる（`{ error: \'…\' }` か、何も返さない）。送れたら欄を空にして、結果をページの上の帯で読み上げる。送れなかったら、書いた文を残して理由を出す。',
      '投稿の欄は、⌘ / Ctrl + Enter でも送れる。Enter だけでは送らない（改行になる）。',
      '続きを、スクロールで勝手に読み込み続けない。キーボードでフッターへ行けなくなり、読み上げでは終わりが分からなくなるため。',
      'フォローのボタンは、押すと起きることを言葉で伝える。フォローする前の名前は「フォローする」。した後の名前は「フォロー中」で、「押すと、フォローをやめます」を説明として読ませる。',
      'プロフィールの名前が、ページの見出し（`h1`）。上の帯の絵とアバターは飾りにしている。',
      '投稿の詳細では、投稿の日時をリンクにしない（いまいるページのため）。',
      'ページの幅は、読みやすい幅（42rem）までにしている。',
    ],
  },
  a11yCaption: 'フィード・投稿の詳細・プロフィールの振る舞い',
  samples: {
    nav: 'コミュニティ',
    views: { forYou: 'おすすめ', following: 'フォロー中' },
    users: { aoi: '佐藤 あおい', haru: '森 はると', mio: '林 みお', ren: '小川 れん' },
    posts: {
      slots: '予約の枠を、埋まっても消さずに残すことにした。\n消すと、押そうとした枠が、指の下で別の時刻に変わる。',
      toast: 'トーストを出しておく時間を、文字の数から決めるようにした。長い文ほど、長く残る。',
      contrast: 'ブランドの色を 1 つ渡すだけで、文字と地の差が保たれるか試している。暗い色でも明るい色でも、いまのところ読める。',
      release: '今週のリリースに、時刻の枠と予約のページが入ります。くわしくは更新履歴へ。',
      table: '表の列を、画面の幅ではなく、表を置いた場所の幅で畳むようにした。横に並べた 2 つの表が、それぞれ自分の幅で形を変える。',
      birth: '生年月日の欄は、カレンダーで選ばせない方がいい。何十年も前の月まで戻るより、数字を打つ方が早い。',
      fresh1: '空きの数を、枠の上の 1 行で伝えるのが良かった。読み上げでも、最初に分かる。',
      fresh2: '日を変えたら時刻を外す、を入れ忘れて、空いていない時刻のまま送れてしまった。直した。',
      old1: '折り返しを文節で決めるようにしたら、題が語の途中で折れなくなった。',
      old2: 'モーダルの閉じ方を数えたら、4 つあった。どれを残すかは、窓の種類で決まる。',
    },
    imageAlt: 'フラクタルの図形',
    menu: { copy: 'リンクをコピー', mute: 'この人をミュートする', report: '報告する' },
    copied: 'リンクをコピーしました',
    muted: 'ミュートしました',
    reported: '報告を受け付けました',
    comments: {
      question: '取り消し線を引くのは、色だけに頼らないためですか。',
      answer: 'そうです。薄い色だけだと、見分けにくい人がいます。',
      thanks: 'なるほど。読み上げではどう読まれますか。',
      more1: 'ラジオボタンなので、「選べない」と読まれます。',
      more2: '空きの数は、枠の上の 1 行で先に読まれます。',
      agree: '枠が動かないのは、押し間違いが減って助かります。',
      kept: '消されたコメントへの返信は、そのまま残ります。',
    },
    author: '投稿者',
    commentMenu: { copy: 'リンクをコピー', report: '報告する' },
    profile: {
      bio: 'デザインエンジニア。フォームと予約まわりの設計を担当している。\n作りながら分かったことを書く。',
      details: { location: '場所', locationValue: '東京', web: 'Web', joined: '登録', joinedValue: '2024年4月' },
      stats: { posts: '投稿', following: 'フォロー中', followers: 'フォロワー' },
      views: { posts: '投稿', media: 'メディア' },
      pinned: '固定',
      mediaEmpty: 'まだメディアがありません',
      message: 'メッセージを送る',
      messageSent: 'メッセージの画面は、この見本にはありません',
    },
  },
};
