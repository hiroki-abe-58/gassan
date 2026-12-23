export default {
  lead: 'ArticleFeedback と NpsSurvey は、使った人に答えを聞く部品。記事の終わりの「役に立ちましたか」と、製品を勧める可能性を 0〜10 で聞くアンケート。どちらも、答えた後は同じ場所がお礼に替わる。ヘルプセンターと問い合わせのページは、テンプレートの「ヘルプセンターと問い合わせ」にある。',
  helpful: {
    title: '「役に立ちましたか」の問い',
    intro:
      '`ArticleFeedback` は、ヘルプの記事やドキュメントの終わりに置く。「はい」「いいえ」を押すと `onVote` で知らせ、お礼に替わる。`onComment` を渡すと、お礼の下に、ひとことの欄（任意）が出る。`children` は「いいえ」の後にだけ出るので、問い合わせへのリンクを置ける。',
    exampleTitle: '記事の終わりの問い',
    exampleDescription: '「いいえ」を押すと、ひとことの欄と、問い合わせへのリンクが出る。',
  },
  nps: {
    title: '勧める可能性のアンケート',
    intro:
      '`NpsSurvey` は、点数（0〜10）と理由（任意）を聞く。点数は、初めはどれも選ばれていない。選ばずに送ると、理由を出して最初の点数へフォーカスを移す。いつ・誰に聞くかと、閉じる・あとで、は利用側が決める（カードやモーダルの中に置く）。',
    exampleTitle: 'カードの中のアンケート',
    exampleDescription: '点数を選んで送ると、お礼に替わる。選ばずに送ると、理由が出る。',
  },
  behavior: {
    title: '作りの考え方',
    body: [
      '「はい」「いいえ」は、問いを名前にした束（`role="group"`）の中のボタン。押したボタンは処理中になり、もう一方は押せなくなる。',
      '答えた後は、同じ器がお礼に替わって、フォーカスを受け取る。押したボタンがページから消えるので、そのままだとフォーカスが行き場を失う。',
      'ひとことの欄の名前は、答えで変える。「はい」なら、よかった点。「いいえ」なら、足りなかった点。空のまま送ったら、欄へフォーカスを戻す。',
      '答えは 1 回だけ。やり直しのボタンは持たない。数も数えない（値は利用側が持つ）。',
      '点数は 11 個のラジオ。矢印キーで移り、Tab では束に 1 回だけ止まる。問いは `legend` で、両端の言葉（「0 まったく勧めない」「10 強く勧める」）は、束の説明として読み上げる。',
      '点数は、初めはどれも選ばない。色も付けない。既定の値や、赤から緑の帯は、答えを寄せる。',
      '広い器では 11 個を 1 行に並べる。狭い器では、当たりの大きさ（44px）を保ったまま折り返す。',
      '送れなかったら、選んだ点数と書いた文を残して、理由を出す。',
    ],
  },
  codeCaption: '使い方',
  code: `import { ArticleFeedback, NpsSurvey } from '@genelab/gassan';

<ArticleFeedback
  onVote={(helpful) => api.vote(articleId, helpful)}
  onComment={({ helpful, comment }) => api.comment(articleId, helpful, comment)}
>
  <a href="/tickets/new">解決しないときは、問い合わせる</a>
</ArticleFeedback>

<NpsSurvey
  onSubmit={async ({ score, comment }) => {
    await api.nps({ score, comment });
  }}
/>`,
  a11yCaption: '答えを聞く部品の仕様',
};
