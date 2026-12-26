export default {
  lead: 'ReactionButton・Post・CommentThread は、人が書いたものを並べる所の部品。フィードの投稿、記事の下のコメント、製品のレビューへの返信のように、書いた人・日時・本文と、それへの反応を見せる所で使う。ページごと用意したものは、テンプレートの「フィードとプロフィール」にある。',
  reaction: {
    title: '数つきの切り替えボタン',
    intro:
      '`ReactionButton` は、押して切り替えるボタンに、数を添えたもの。いいね・リポスト・ブックマークの印を持つ（`kind`）。値は利用側が持ち、押されたら `onPressedChange` で反対の値を知らせる。',
    exampleTitle: 'いいね・リポスト・ブックマーク',
    exampleDescription: '押すと、状態と数が替わる。数は短く書く（1.2万）。',
  },
  post: {
    title: '投稿',
    intro:
      '`Post` は、書いた人・日時・本文・絵と、返信・リポスト・いいね・ブックマークを 1 つにまとめる。ボタンは、渡した操作のぶんだけ出る。枠や地は持たないので、一覧の区切りは置く側が決める。',
    exampleTitle: '投稿',
    exampleDescription: 'いいねとブックマークを押せる。右上のボタンから、メニューを開ける。日時は、投稿のページへのリンク。',
  },
  thread: {
    title: 'コメントのスレッド',
    intro:
      '`CommentThread` は、コメントと、その返信の木。返信は、元のコメントの下に字下げして並べる。返信のボタンで、そのコメントの下に欄が開く。',
    exampleTitle: '返信のあるコメント',
    exampleDescription: '「返信」で欄を開いて送れる。「返信 3件」で畳める。「ほかの返信を表示」で、残りを読み込む。',
  },
  poll: {
    title: '投票',
    intro: '`Poll` は、問いと選択肢を出して、投票したら、同じ器が結果に替わる。投稿に付けるアンケートや、コミュニティで「次に何を取り上げるか」を聞く所で使う。',
    exampleTitle: '1 つ選んで投票する',
    exampleDescription: '選んで「投票する」を押すと、結果に替わる。下は、締め切った投票（いくつでも選べたもの）。',
    notes: [
      '投票の前は、結果を見せない。票の数が、答えを寄せるため。出すのは、票の合計だけ。',
      '結果は、渡した順のまま並べる。票の多い順に並べ替えると、選んだ選択肢の場所が変わって、見失うため。',
      '結果は、名前・票の数・割合を字で出す。帯は飾りで、字の下に引く。字に重ねると、割合によって字の地の色が変わり、読みにくくなるため。',
      '自分が投票した選択肢は、帯の色だけでなく、印と太い字で示し、「あなたの投票」と読み上げる。',
      '投票が送れると、結果がフォーカスを受け取る。押したボタンが、ページから消えるため。送れなかったら、選んだ選択肢を残して理由を出す。',
      '票の数は部品が持たない。`onVote` で受けた id をサーバーへ送り、新しい票の数を `options` に渡し直す。すでに投票している人には `voted` を渡して、初めから結果を出す。',
      'いくつでも選べる投票（`multiple`）は、票の合計が人の数より多くなる。割合の分母を人の数にするなら、`voters` を渡す。',
      '割合は整数に丸めるので、足しても 100% にならないことがある。',
      '締め切ったら `closed` を渡す。投票していない人にも、結果だけを出す。締め切りまでの残りは `footer` に書く（秒を刻むなら `Countdown`）。',
      '投票のやり直しと取り消し、選択肢の追加、誰が投票したかの一覧は持たない。',
    ],
  },
  behavior: {
    title: '作りの考え方',
    body: [
      '切り替えのボタンは、状態を `aria-pressed` で伝える。名前（「いいね」）は、状態で変えない。数は名前に続けて読まれる（「いいね 12」）。',
      '押した状態は、色だけでなく、印の塗り（リポストは線の太さ）と、数の太さでも示す。',
      '値は部品が持たない。押した瞬間に見た目を替えたいなら、利用側が先に値を替え、失敗したら戻す。',
      '投稿は `article` で、名前は、書いた人と日時（「佐藤 あおい 5 分前」）。アバターは飾りにしている（名前が横に出ているため）。',
      '日時は `time` 要素で、「5 分前」「昨日」のように書く。7 日より前は日付にし、年が違えば年も書く。絶対の日時は、`title` に持つ。',
      '投稿の全体は押せない。中に、リンクやボタンがあるため。投稿のページへは、日時のリンクで行く。',
      '本文は、書かれた改行のまま出す。長い語や URL は、途中で折る。',
      'コメントは一覧の項目で、返信は項目の中の一覧。入れ子が、そのまま返信の関係になる。字下げは 3 段までで、それより深い返信は同じ位置に並べる（`maxDepth`）。',
      '返信の欄は、開くとフォーカスを受け取る。送れたら欄を閉じ、返信のボタンへフォーカスを戻して、送ったことを読み上げる。送れなかったら、書いた文を残して理由を出す。',
      '返信を畳むボタンの名前（「返信 3件」）は、開閉で変えない。開閉は `aria-expanded` で伝える。',
      '消されたコメントは、「このコメントは削除されました」と書いて、返信だけを残す。',
    ],
  },
  codeCaption: '使い方',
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
  label="コメント"
  comments={comments}
  onReply={async (parentId, text) => {
    const result = await sendReply(parentId, text);
    if (!result.ok) return { error: result.message };
  }}
  onLikeChange={(id, liked) => likeComment(id, liked)}
  onLoadReplies={(id) => loadReplies(id)}
/>

<ReactionButton label="いいね" pressed={liked} count={count} onPressedChange={setLiked} />`,
  a11yCaption: '数つきの切り替えボタン・投稿・コメントのスレッドの振る舞い',
};
