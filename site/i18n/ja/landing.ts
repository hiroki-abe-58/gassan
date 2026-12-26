export default {
  lead: 'ヒーロー・機能・事例・行動を促す節は、製品を紹介するページ（ランディングページ）の部品。順番待ちは、公開の前や招待制の間に、メールアドレスだけを預かるページ。どれも公開ページの外枠（`SiteLayout`）の中に置く。',
  sections: {
    title: 'ランディングの節',
    intro:
      '`HeroSection`・`FeatureSection`・`TestimonialSection`・`CtaSection` を、`SiteLayout` の中に上から並べる。節どうしの間は、隣り合ったときに自動で空く。中身（文・行き先・絵）は props で渡す。見本のボタンは、ほかの見本（登録・料金・お問い合わせ）へつながっている。',
    code: `import { CtaSection, FeatureSection, HeroSection, SiteLayout, TestimonialSection } from '@genelab/gassan';

<SiteLayout current="/">
  <HeroSection
    variant="split"
    eyebrow="新機能: 予約のページができました"
    title="チームの仕事を、1 つの場所に"
    description="顧客・予約・請求を、同じ画面で扱える。"
    primary={{ label: '無料で始める', href: '/sign-up' }}
    secondary={{ label: '料金を見る', href: '/pricing' }}
    note="クレジットカードは要りません"
    media={<img src="/screenshot.png" alt="顧客の一覧の画面" />}
  />
  <FeatureSection
    title="毎日の仕事を、軽くする"
    features={[
      { icon: <UsersIcon />, title: '顧客の管理', description: '連絡先と、やりとりの履歴をまとめる。', href: '/features/customers' },
      { icon: <CalendarIcon />, title: '予約', description: '空きの確認から確定までを、1 枚のページで。' },
    ]}
  />
  <TestimonialSection
    title="お客様の声"
    logos={[{ name: 'Borealis', src: '/logos/borealis.svg' }]}
    testimonials={[
      {
        quote: '登録の途中で離れる人が、目に見えて減りました。',
        name: '佐藤 あおい',
        role: 'デザイン責任者、Borealis',
        link: { label: 'Borealis の事例を読む', href: '/cases/borealis' },
      },
    ]}
  />
  <CtaSection
    title="まずは、無料で試す"
    description="5 分で使い始められます。"
    primary={{ label: '無料で始める', href: '/sign-up' }}
    secondary={{ label: '営業に相談する', href: '/contact' }}
  />
</SiteLayout>`,
  },
  soon: {
    title: 'ヒーローの中の順番待ち',
    intro:
      '公開の前のページでは、ヒーローのボタンの代わりに、順番待ちのフォーム（`WaitlistForm`）を置ける。`HeroSection` と `CtaSection` は、子として渡したものを、ボタンの下・注記の上に置く。見本では、どのアドレスでも登録できる。',
    code: `import { HeroSection, WaitlistForm } from '@genelab/gassan';

<HeroSection
  eyebrow="もうすぐ公開"
  title="予約を、取りこぼさない"
  description="公開の準備ができしだい、登録の順にご案内します。"
  note="登録は無料です。お知らせのほかに、メールは送りません。"
>
  <WaitlistForm
    count={waiting}
    onSubmit={async ({ email }) => {
      const result = await joinWaitlist(email);
      if (!result.ok) return { error: result.message };
      return { position: result.position };
    }}
  />
</HeroSection>`,
  },
  waitlist: {
    title: '順番待ち',
    intro:
      '`WaitlistPage` は、見出し・説明・登録のフォームだけのページ。登録できたら、フォームが結果（送り先と、分かるなら順番）に替わる。見本では、「taken」で始まるアドレスを入れると、登録できなかったときの形を試せる。',
    code: `import { WaitlistPage } from '@genelab/gassan';

<WaitlistPage
  count={waiting}
  sender="no-reply@example.com"
  onSubmit={async ({ email }) => {
    const result = await joinWaitlist(email);
    if (!result.ok) return { error: result.message };
    return { position: result.position };
  }}
  done={<a href={shareUrl}>友だちに知らせる</a>}
/>`,
  },
  behavior: {
    title: '作りの考え方',
    body: [
      '節は、中身を受けて並べるだけの部品。並びは、目に見える順と読む順が同じ（短い言葉 → 見出し → 説明 → ボタン → 注記 → 絵）。CSS で順を入れ替えない。',
      '強いボタン（primary）は、1 つの節に 1 つだけ。ボタンは、行き先へのリンクとして描く（`SiteProvider` の `linkComponent` を通る）。',
      'ヒーローの見出しは、ページの見出し（`h1`）。ページの見出しが別にあるときは、`headingLevel={2}` にする。機能・事例・行動を促す節は、見出しを名前にした節（`section`）になる。',
      '機能の題は、節の見出しの 1 つ下の段の見出し。くわしいページがあれば、題そのものがリンクになる。「くわしく見る」を機能の数だけ並べると、読み上げでは、どれも同じ名前のリンクになるため。',
      '機能の印は飾りで、読み上げない。印だけで意味を伝えない（題と説明を必ず書く）。',
      '声は `figure` で、言葉は `blockquote`、話した人は `figcaption`。アバターは飾りにしている（名前が横に出ている）。事例へのリンクは、「Borealis の事例を読む」のように、どの事例かが分かる文字にする。',
      'ロゴは、名前のある一覧。絵の代わりの文は、会社の名前。絵を渡さなければ、名前を文字で出す。ロゴの絵の色（ダークでの見え方）は、渡す側で用意する。',
      '形は、画面ではなく、節の自分の幅で決める。`variant="split"` のヒーローも、狭い所では絵が文の下へ回る。機能は 1 列 → 2 列 → 渡した列の数（`columns`）、声は、カードの幅の下限で列の数が決まる。',
      '地の色で囲むのは、行動を促す節だけ。声のカードは、1px の線と面の色だけにしている。',
      '順番待ちで聞くのは、メールアドレス（と、規約とプライバシーポリシーへの同意）だけ。登録できたら、フォームを結果に差し替えて、結果へフォーカスを移す。`onSubmit` が `{ position }` を返すと順番を、`{ error }` を返すと理由を出す。',
      '動く背景・自動で切り替わる声・数が増えていく演出は、持たない。',
    ],
  },
  a11yCaption: 'ランディングの節と、順番待ちの振る舞い',
  samples: {
    hero: {
      eyebrow: '新機能: 予約のページができました',
      title: 'チームの仕事を、1 つの場所に',
      description: '顧客・予約・請求を、同じ画面で扱える。入力は少なく、次にすることは、いつも見える。',
      primary: '無料で始める',
      secondary: '料金を見る',
      note: 'クレジットカードは要りません。14 日間、すべての機能を試せます。',
    },
    features: {
      eyebrow: '機能',
      title: '毎日の仕事を、軽くする',
      description: 'よく使うものを、迷わない形で。',
      items: {
        customers: { title: '顧客の管理', description: '連絡先と、やりとりの履歴を、1 人ずつまとめる。探す・絞る・書き出すが、同じ表でできる。' },
        booking: { title: '予約', description: '空きの確認から確定までを、1 枚のページで。埋まった枠も消さないので、押し間違いが起きにくい。' },
        billing: { title: '料金と請求', description: '次の請求の額と日を、先に見せる。席を増やす前に、いくら変わるかが分かる。' },
        chat: { title: 'チャット', description: 'チームの会話を、仕事のすぐ横に。読んだ所から、続きを読める。' },
        files: { title: 'ファイル', description: '資料を、フォルダーで分けて置く。アップロードの進み具合と、失敗した理由が見える。' },
        audit: { title: '監査ログ', description: '誰が、いつ、何をしたかを残す。期間と人で絞って、CSV に書き出せる。' },
      },
    },
    voices: {
      eyebrow: '事例',
      title: 'お客様の声',
      description: '小さなチームから、数百人の会社まで。',
      items: {
        sato: {
          quote: '登録の途中で離れる人が、目に見えて減りました。聞くことを減らしただけで、ここまで変わるとは思いませんでした。',
          name: '佐藤 あおい',
          role: 'デザイン責任者、Borealis',
          link: 'Borealis の事例を読む',
        },
        mori: {
          quote: '問い合わせの半分は「次に何をすればいいか」でした。いまは、画面がそれを先に言ってくれます。',
          name: '森 はると',
          role: 'カスタマーサポート、Lumina',
          link: 'Lumina の事例を読む',
        },
        hayashi: {
          quote: 'キーボードだけで最後まで使えるので、社内の全員に同じ道具を渡せました。',
          name: '林 みお',
          role: '情報システム、Kanata',
          link: 'Kanata の事例を読む',
        },
      },
    },
    cta: {
      title: 'まずは、無料で試す',
      description: '5 分で使い始められます。チームの人数が増えても、料金は、使った席のぶんだけ。',
      primary: '無料で始める',
      secondary: '営業に相談する',
      note: '14 日間は無料です。途中でやめても、料金はかかりません。',
    },
    soon: {
      eyebrow: 'もうすぐ公開',
      title: '予約を、取りこぼさない',
      description: '空きの確認から確定までを、1 枚のページで。公開の準備ができしだい、登録の順にご案内します。',
      note: '登録は無料です。お知らせのほかに、メールは送りません。',
      features: {
        title: '公開のときに使えるもの',
        items: {
          slots: { title: '時刻の枠', description: '埋まった枠も消さずに残す。空きの数は、枠の上の 1 行で伝える。' },
          calendar: { title: '予定表のファイル', description: '確定した予約を、手元のカレンダーに入れられる。' },
          reminder: { title: '前の日のお知らせ', description: '予約の前の日に、メールで知らせる。' },
        },
      },
    },
    waitlist: {
      taken: 'このアドレスは、すでに登録されています。',
      share: 'この見本には、紹介のページはありません',
      shareLink: '友だちに知らせる',
    },
  },
};
