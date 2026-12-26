export default {
  lead: 'PaymentCardFields は、支払いのカードの番号・有効期限・セキュリティコード・名義の欄の束。番号を 4 桁ずつ区切り、頭の数字からブランドを見分け、ブラウザのカードの自動入力に応える。値はどこにも送らない。',
  form: {
    title: '見本',
    intro: '番号を打つと、欄の下にブランドの名前が出る。American Express の番号（37 で始まる）では、区切り方とセキュリティコードの桁数が変わる。',
    exampleTitle: 'カードで支払う',
    exampleDescription: '「支払う」を押すと、番号の桁数とチェックの数字、有効期限、セキュリティコードの桁数を確かめる。',
  },
  functions: {
    title: '番号と有効期限の関数',
    intro: '欄が使っている関数は、単体でも使える。どれも画面を持たないので、サーバーでの検査にも同じものを使える。',
    tableCaption: 'カードの番号と有効期限の関数',
    head: { name: '関数', does: 'すること' },
    rows: [
      { name: 'cardBrand(number)', does: '番号の頭からブランドを見分ける（Visa・Mastercard・American Express・JCB・Diners Club・Discover・UnionPay）。分からなければ `null`' },
      { name: 'formatCardNumber(value)', does: '数字だけにして 4 桁ずつ区切る。American Express は 4-6-5、Diners Club の 14 桁は 4-6-4' },
      { name: 'isCardNumber(value)', does: '桁数とチェックの数字（Luhn）が合っているか' },
      { name: 'formatCardExpiry(value)', does: '「月/年」（`08/29`）にそろえる。`8` は `08` に、`08/2029` は `08/29` にする' },
      { name: 'isCardExpiry(value, now?)', does: '形が合っていて、まだ切れていないか。書かれた月の終わりまで通す' },
      { name: 'cardCodeLength(brand)', does: 'セキュリティコードの桁数（American Express は 4、ほかは 3）' },
    ],
    body: [
      '`isCardNumber` が見つけるのは打ち間違いだけ。そのカードが使えるかどうかは、決済の事業者に問い合わせるまで分からない。',
      'ブランドの番号の範囲は増えることがある。見分けられない番号も誤りにはせず、桁数（12〜19 桁）とチェックの数字が合えば通す。',
    ],
  },
  security: {
    title: 'カードの番号を扱うとき',
    callout:
      'カードの番号を扱うアプリは PCI DSS に従う。多くのアプリでは、決済の事業者が用意する欄（iframe）に番号を打たせ、返ってきたトークンだけをサーバーへ送る。そうすると番号が自分のページもサーバーも通らず、対策と検査の範囲がいちばん小さくなる。この部品で欄を自分で描くのは、事業者の欄を使えない事情があるときと、社内の業務アプリのように、すでにその範囲で運用しているとき。',
    body: [
      '`name` を渡すとネイティブの form 送信に値が載る。番号をトークンに替えてから送るなら、`name` は渡さない。',
      'セキュリティコードは保存しない（PCI DSS は、承認の後に持ち続けることを禁じている）。ログや分析の道具にも流さない。',
      '欄には `autocomplete="cc-number"` などを付けてある。ブラウザや端末が持っているカードを、利用者が選んで入れられる。',
    ],
  },
  a11yCaption: 'カードの欄が満たす仕様',
};
