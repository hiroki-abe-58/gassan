# gassan

[English](./README.md) · **日本語** · [简体中文](./README_zh.md) · [繁體中文](./README_zh-Hant.md) · [한국어](./README_ko.md) · [ไทย](./README_th.md)

ネイティブ `<dialog>` を土台にした、SaaS のための React UI ライブラリ。

モーダル・フォーム部品・UI 部品・トースト・コマンドパレットから、ログイン・エラー・料金のページ、設定・メンバー・請求を中に持つアプリの枠まで、どれも部品を 1 つ置くだけで出せる。
フォーカストラップ・Esc・背景の inert 化・top layer は**一行も実装していない**。ブラウザに任せている。
日本語・中国語・韓国語の折り返しとアクセシビリティは、仕様に書いてテストで確かめている。

- **モーダル** — 5 つの類型。活性化ゲート（「最後まで読んだら」「チェックしたら」押せるボタンを、`disabled` を使わずに作る）。アクセシブルネームを完全に保つタイトルの省略。8 種類の `CloseReason`（拒否するときは必ず理由を返す）。段で止まるシート。黒 60% の決め打ちをやめた、意図別の 4 段階のスクリム
- **フォーム部品** — テキスト・パスワード・検索・数値・確認コード・チェックボックス・ラジオ・セグメント・評価・スイッチ・チップ・スライダー・セレクト・コンボボックス・日本の祝日と期間の選択を持つカレンダー・時刻・タグ・パスワードの強さ・ファイル。中身はネイティブの要素のまま枠と印を描き替え、色はテーマのアクセントに従う。一覧とカレンダーは top layer に出るので、モーダルに切り取られない。`Field` は、ラベルを入力欄の中に置き、フォーカスや入力で左上へ縮んで退かせる形（`labelPlacement="floating"`）にもできる
- **UI 部品** — ボタン・バッジ・アバター・進み具合・骨組み・カード・数の要約・空の状態・名前と値の一覧・出来事の並び・知らせの帯・タブ・アコーディオン・ツールチップ・ポップオーバー・メニュー・パンくず・ページ送り・ステップ・ページの見出しの帯・データの表（並べ替え・行の選択・まとめての操作）・コマンドパレット（⌘K）
- **トースト** — 消えるまでの残り時間をメーターで見せる。ポインタとフォーカスで止まり、払っても手でも閉じられる
- **ページのテンプレート** — ログイン・アカウントの作成・2 段階認証・パスワードの再設定・メールの確認・ログアウト・IANA に登録された 4xx / 5xx の 40 個すべてとオフラインのエラー・メンテナンス・規約とプライバシーポリシー・よくある質問・料金・お問い合わせ・更新履歴。アプリの枠と、その中の設定・メンバー・料金と請求・はじめの設定・招待を受けるページ
- **日本語・中国語・韓国語の折り返し** — ボタンもタイトルも表のセルもグラフの要約も、語の途中では改行しない。日本語は文節（「プロフィールを｜編集」であって、「プロフィールを編｜集」にはしない）、中国語は語、韓国語は空白の切れ目でだけ折る。タイ語と英語はブラウザがもともと正しく折るので、手を出さない
- **動きとテーマ** — 4 段の動きから選べる（動きを減らす設定には必ず従う）。ライトとダーク、任意のプライマリカラー。どの色を選んでも、文字と塗りが WCAG のコントラスト比を満たすように導く

**ドキュメントサイト: <https://hiroki-abe-58.github.io/gassan/>**
— 設計思想（存在理由・4層モデル・5類型・アクセシビリティ）、スタイル（スクリム・色とコントラスト・テーマ・寸法・折り返し・モーション）、
全コンポーネントとフォーム部品の動くデモと API、ページのテンプレート、393項目の振る舞い仕様を、Material Design 3 のガイドラインのような形で読める。
サイトは日本語・[English](https://hiroki-abe-58.github.io/gassan/#/en)・[简体中文](https://hiroki-abe-58.github.io/gassan/#/zh-Hans)・[繁體中文](https://hiroki-abe-58.github.io/gassan/#/zh-Hant)・[한국어](https://hiroki-abe-58.github.io/gassan/#/ko)・[ไทย](https://hiroki-abe-58.github.io/gassan/#/th) で読める（トップバーの地球の印で切り替える）。
ライト・ダークの表示とプライマリカラーも切り替えられる。どの色を選んでも、文字と塗りが WCAG のコントラスト比を満たすように色を導いている。
表・件数・API の説明はすべて仕様書と型定義からビルド時に生成していて、手で書いた数値は無い。

設計の全文は [`modal.skill.md`](./modal.skill.md)（393項目の振る舞い表・意思決定マトリクス・品質ルーブリック）にある。
AI コーディング時はそのファイルをコンテキストに入れる。

| 文書 | 内容 |
|---|---|
| [`docs/traceability.md`](./docs/traceability.md) | `modal.skill.md` の393項目が、どのテスト・どの CSS で満たされているかの対応表。`npm run check:trace` が機械検証する |
| [`docs/requirements-audit.md`](./docs/requirements-audit.md) | 元の要件を分解し、「実装済み / 合成で対応 / ロードマップ」を1行ずつ示した監査表 |
| [`docs/control-recipes.md`](./docs/control-recipes.md) | gassan の入力部品をモーダルに載せる最小例と、gassan に無い部品をほかのライブラリから包むときの注意 |
| [`docs/library-landscape.md`](./docs/library-landscape.md) | native `<dialog>` / Base UI / React Aria / Radix の比較（2026-09-29 時点、一次資料のみ） |

仕様書（`modal.skill.md`）と `docs/` は日本語で書いている。ドキュメントサイトは説明を 6 言語に訳していて、
仕様書から引いた文（振る舞いの項目名と要点・実装ノート・API の説明）は原文の日本語のまま載せている。

---

## インストール

npm で公開している（[`@genelab/gassan`](https://www.npmjs.com/package/@genelab/gassan)）。

```bash
npm install @genelab/gassan
```

```tsx
import { Modal } from '@genelab/gassan';
import '@genelab/gassan/styles.css';
```

peer は React 18.2 以上（19 でも動く）。Next.js App Router では `"use client"` 済みなので、そのまま import できる。

ライブラリが出す文字列（読み上げ・ボタンの文言）の既定は日本語。英語にするには `<GassanProvider labels={englishLabels}>` で包む（どちらもパッケージから export している）。
ほかの言語は `labels` に自分の文字列を渡す（部分指定でよい）。ドキュメントサイトの中国語・韓国語・タイ語の文言
（[`site/i18n/<言語>/`](https://github.com/hiroki-abe-58/gassan/tree/main/site/i18n) の `gassan.ts`）を下敷きにできる。
カレンダーの月名・曜日とファイルの大きさは、`labels.locale`（BCP 47。既定は `ja-JP`）から `Intl` で出す。

---

## 最小の例

```tsx
function Example() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)}>開く</button>

      <Modal.Root kind="form" open={open} onOpenChange={setOpen}>
        <Modal.Header>
          <Modal.Controls end={<Modal.Close />} />
          <Modal.Title>プロフィールを編集</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Modal.Field label="表示名" required>
            {(control) => <Modal.Input {...control} />}
          </Modal.Field>
        </Modal.Body>

        <Modal.Footer>
          <Modal.Button variant="tertiary" closeOnClick="close-button">やめる</Modal.Button>
          <Modal.Button variant="primary" onAction={save}>保存する</Modal.Button>
        </Modal.Footer>
      </Modal.Root>
    </>
  );
}
```

**モーダルは常時マウントする。** `{open && <Modal.Root .../>}` と書いてはいけない。
条件マウントにすると、閉じるアニメーションが原理的に描けなくなる。

---

## ページのテンプレート

アプリのルートに `SiteProvider` を 1 つ置き（製品の名前・ロゴ・行き先・ルーターのリンク部品）、ページは部品を 1 つ置くだけで出す。
テンプレートの見た目は `templates.css` にある。`styles.css` の後に読み込む。

```tsx
import { SiteProvider, SignInPage } from '@genelab/gassan';
import '@genelab/gassan/styles.css';
import '@genelab/gassan/templates.css';

export function SignIn() {
  return (
    <SiteProvider name="Atlas" links={{ home: '/', signUp: '/signup', forgotPassword: '/forgot' }}>
      <SignInPage
        onSubmit={async ({ email, password }) => {
          const ok = await signIn(email, password);
          // 失敗なら既定の文を出す（どちらが違うかを明かさない）
          if (!ok) return { error: true };
        }}
      />
    </SiteProvider>
  );
}
```

ログインした後は `AppShell` が左の案内の帯・上の帯・狭い画面での案内の面を持ち、その中を `SettingsPage`・`MembersPage`・`BillingPage`・`OnboardingPage`・`InviteAcceptPage`・`ChatPage`・`AssistantPage`・`MailboxPage`・`ApiKeysPage`・`AuditLogPage`・`NotificationSettingsPage`・`ResourceListPage`・`ResourceDetailPage`・`ResourceFormPage`・`DashboardPage`・`FileManagerPage`・`ImportPage` で埋める。
渡すのはデータと処理だけ。処理が `{ error }` を返すとその文を読み上げ、二度押しは起きない。
日時は `SiteProvider` の `timeZone` で描く。無ければ見ている人の時間帯で描き、hydration を終えるまでは UTC で描くので、サーバーとブラウザで文字が食い違わない。

---

## 5つの類型

`kind` を決めると、スクリム・dismiss・配置の既定が決まる。複数に当てはまるなら、それは分割すべき2つのモーダルである。

| kind | 用途 | スクリム | Esc | 背景クリック |
|---|---|---|:-:|:-:|
| `confirm` | 取り消せない操作の確認 | default | ○ | ○ |
| `form` | 入力 | default | ○ | **×** |
| `view` | 閲覧・拡大 | default | ○ | ○ |
| `consent` | 同意・必須の確認 | strong | **×** | **×** |
| `flow` | 複数ステップ | default | ○ | **×** |

閉じない設定でも無言で無視しない。パネルが震え、理由が読み上げられる。

---

## 活性化ゲート

ここが他のライブラリと最も違う部分。

```tsx
<Modal.Body readGate="read">
  {/* 長い規約 */}
  <Modal.Consent gate="terms">規約に同意します</Modal.Consent>
  <Modal.GateStatus />
</Modal.Body>

<Modal.Footer>
  <Modal.Button variant="primary" gate>同意して続ける</Modal.Button>
</Modal.Footer>
```

**`disabled` を使わない。** `aria-disabled` にする。
`disabled` はフォーカスを受け取らないので、なぜ押せないのかを本人が確かめる手段が消えるからだ。
押されたら理由を読み上げ、詰まっている場所へフォーカスを移す。

**読了判定は論理和で行う。**

1. 末尾センチネルが可視になった（マウス・タッチ）
2. 末尾マーカーにフォーカスが到達した（キーボード・スクリーンリーダー）
3. そもそもスクロールが要らない高さだった

スクロール位置だけで判定すると、仮想カーソルで読む利用者は scroll イベントを発生させないため、永久にボタンを押せない。

任意の条件は `Modal.Gate` で登録できる。

```tsx
<Modal.Gate
  name="min-3"
  satisfied={selected.length >= 3}
  reason="3つ以上選んでください"
  focus={() => listRef.current?.focus()}
/>
```

**ゲートは、登録が出揃うまで閉じている。**

ゲートは子の effect で登録される。サーバーでは effect が走らず、クライアントでも最初のレンダーでは走っていない。
その窓では登録簿が空になるが、それは「条件が無い」ではなく「まだ分からない」である。
`gate` を付けたボタンはサーバー側のマークアップでも `aria-disabled="true"` になり、
マウント後に実際の条件へ差し替わる。ゲートが 1 つも無ければ、そこで押せるようになる。

| 書き方 | 登録前 | 意味 |
|---|---|---|
| `gate` / `gate={true}` | 閉じる | 参照する条件の集合がまだ確定していない |
| `gate={['terms']}` | 閉じる | 未登録の名前は未充足として合成する |
| `gate={[]}` | 開く | 条件ゼロだと確定している。待つ理由が無い |

サーバーのマークアップとクライアントの初回レンダーが一致するので、hydration のずれは起きない。
理由テキストは `GassanProvider` の `unresolvedReason` で差し替えられる。

---

## 折り返し（日本語・中国語・韓国語）

ブラウザに任せると、日本語はどの文字の間でも改行される。狭いボタンは「プロフィールを編｜集」になる。
中国語（「编辑个人资｜料」）と韓国語（「프로필 편｜집」）も、同じように語の途中で割れる。
gassan は語の途中では改行しない。タイトル・説明・ボタン・入力欄のラベル・表のセル・グラフの要約など、部品が文字を描くところはすべて対象。

| 言語 | ブラウザ任せ | gassan |
|---|---|---|
| 日本語 | どの文字の間でも折れる | 文節の切れ目でだけ折る（「プロフィールを｜編集」） |
| 中国語（簡体・繁体） | 語の途中で折れる（「编辑个人资｜料」） | 語の切れ目でだけ折る（「编辑个人｜资料」） |
| 韓国語 | 語の途中で折れる（「프로필 편｜집」） | 空白でだけ折る（「프로필｜편집」） |
| タイ語・ラオ語・クメール語・ビルマ語 | 辞書で語の切れ目を探して折る（もともと正しい） | 手を出さない |
| 英語など空白で語を区切る言語 | 空白で折れる（もともと正しい） | 手を出さない |

言語ごとに、Chrome で狭い箱に入れて実際の改行位置を測って決めた。
タイ語などに手を出さないのは意図的で、`word-break: keep-all` を掛けるとブラウザ自身の辞書の切れ目まで消え、かえって語の途中で折れる。

```tsx
// gassan の部品の中では既定で効いている。自分の UI には Phrase を使う
const edit = (
  <button type="button">
    <Phrase>プロフィールを編集</Phrase>
  </button>
);

// ブラウザ任せに戻す（既定は 'phrase'）
const plain = <GassanProvider lineBreak="browser">{edit}</GassanProvider>;
```

- 言語は文字列の文字で決める。かなを含めば日本語、ハングルを含めば韓国語、どちらも無く漢字を含めば中国語。`lang` 属性を付け忘れても結果は変わらない。
- 切れ目は `Intl.Segmenter` と文字種の規則で決める（依存は足さない）。切れ目に `<wbr aria-hidden="true">` を置き、文字列には `word-break: keep-all` を掛ける。器より長い文節は、はみ出さずに文字単位で折る。韓国語は印が要らず、`keep-all` だけで空白でだけ折れる。
- 文字は 1 つも足さないので、読み上げの名前・コピーした文字列・検索は変わらない。素の `<wbr>` は Chrome で読み上げの名前に空白を混ぜるので、`aria-hidden` を付けている。
- サーバーとクライアントで同じマークアップになる。

---

## コンポーネント

| 名前 | 役割 |
|---|---|
| `Modal.Root` | 層1〜3。`<dialog>` / scrim / パネル / ライブリージョン |
| `Modal.Header` `Modal.Controls` | ヘッダと 1fr auto 1fr の3スロット |
| `Modal.Back` `Modal.Close` `Modal.Indicator` | 戻る / 閉じる / 現在地 |
| `Modal.Title` `Modal.Description` | 名前と説明（aria に自動配線） |
| `Modal.Body` `Modal.Section` | 唯一のスクロール領域とサブセクション |
| `Modal.Footer` `Modal.Button` | ボタン階層・ゲート・二重送信防止 |
| `Modal.Gate` `Modal.Consent` `Modal.GateStatus` | 活性化ゲート |
| `Modal.Media` `Modal.Gallery` | 画像・動画・音声・スライダー |
| `Modal.Field` `Modal.Fieldset` | 1 つの欄と選択肢の束に、名前・ヘルプ・エラーを配線する |
| `Modal.Input` `Modal.PasswordInput` `Modal.SearchInput` `Modal.Textarea` `Modal.NumberField` `Modal.CodeInput` | テキスト入力 |
| `Modal.Checkbox` `Modal.CheckboxGroup` `Modal.RadioGroup` `Modal.Segmented` `Modal.Rating` `Modal.Switch` `Modal.Chips` | 選択肢 |
| `Modal.Slider` `Modal.RangeSlider` | スライダー（摘みと塗りはテーマの色） |
| `Modal.Select` `Modal.Combobox` `Modal.DatePicker` | 一覧・カレンダーを top layer に出す部品 |
| `Modal.FileDrop` | ファイルの受け皿（ドロップにも `accept` を当てる） |
| `Modal.Table` `Modal.Alert` | 横スクロールする表・送信結果のまとめ |
| `Modal.Chart` | 持ち込んだ図（外部のライブラリ・自前の SVG や canvas）の器。名前（`label`）と傾向のテキスト代替（`summary`）を配線し、元データを `<details>` で開閉する |
| `Modal.Handle` | シートのつまみ。段があれば `role="slider"` の操作子、無ければ掴みどころの飾り |
| `ModalHost` `useModals` | 命令的 API（`await confirm()`） |
| `Modal.Calendar` `Modal.RangeCalendar` `Modal.DateRangePicker` `Modal.TimePicker` `Modal.ColorPicker` | 日本の祝日と期間の選択を持つカレンダーと、テーマで描く時刻の選択と色の選択 |
| `Modal.TagInput` `Modal.PasswordStrength` | タグ（貼り付けと IME に対応）と、新しいパスワードの強さ |
| `Modal.NativeSelect` `Modal.EmailInput` `AddressFields` `NameFields` `BirthDateInput` `BankAccountFields` | 日本の入力。全角半角・ハイフン・かなを受け取った側でそろえ（`Input` の `normalize` と `toHalfWidth` などの関数）、郵便番号から住所を、変換前の読みからフリガナを入れる。自動入力が効くネイティブの select、メールの打ち間違いの候補、和暦を添えた生年月日、ゆうちょ銀行の記号・番号を振込用に直す口座 |
| `Modal.MultiSelect` `Modal.DateTimePicker` `InlineEdit` `PaymentCardFields` | 入力の 2 段目。選んだものをタグで並べ、選んでも一覧を閉じないセレクト。日付と時刻を 1 つの値（`YYYY-MM-DDTHH:mm`）にする欄。値を読む形のまま置き、押すとその場で欄に変わる編集（Enter で保存・Esc でやめる。失敗したら打った文字を残す）。番号を区切り、ブランドを見分け、ブラウザのカードの自動入力に応えるカードの欄（どこにも送らない。`isCardNumber` などの関数は、サーバーの検査にも使える） |
| `RichTextEditor` `RichTextContent` `sanitizeRichText` | リッチテキスト。太字・見出し・箇条書き・引用・コード・リンクを付けて書ける欄で、値は決まった要素だけの HTML。貼り付けた HTML は無害化してから入れ、「元に戻す」は欄が自分で覚える。`RichTextContent` は保存した HTML を流し込まずに React の要素として描き、`sanitizeRichText` は DOM を使わないので、サーバーでも保存の前に同じ検査ができる |
| `VideoPlayer` `AudioPlayer` | 動画と音声のプレーヤー。ブラウザの controls を使わず、再生・再生位置・ミュート・音量・再生速度・字幕・全画面を gassan のボタン・スライダー・メニューで描く。名前とキー（`k` / Space・矢印・`m`・`f`。プレーヤーの中にフォーカスがある間だけ効く）は、ブラウザと言語に依らず同じ。操作の帯は絵に重ねて隠さず、下にいつも出す。再生位置のつまみは、位置を言葉で読み上げる（「4 分 56 秒のうち 1 分 23 秒」）。自動再生とループは持たない |
| `ImageZoom` `ImageViewer` `ImageCompare` | 拡大できる画像・画像のビューア・前後の比較。拡大は絵の大きさを変えるだけで、動かすのはブラウザのスクロール（指・ホイール・キー・スクロールバーが、そのまま効く）。ボタン・`+` / `-` / `0`・Ctrl（⌘）とホイール・2 本指・2 度押しで拡大でき、どれでもポインタの下の絵は動かない。ビューアは窓いっぱいのモーダルで、「前へ・次へ」・矢印・指で送る。読み込むのは、いまの 1 枚と両隣だけ（開くまでは読み込まない）。前後の比較の仕切りは、絵に重ねたスライダーで、位置を言葉で読み上げる（「前 40%・後 60%」） |
| `Price` `RatingStars` `ProductCard` `ProductGrid` `RadioCards` | ものを売る画面の部品。価格（値引きは、打ち消し線だけに頼らず、「現在の価格」「通常価格」と言葉でも伝える）、評価の星（読み上げは 1 文）、商品のカードとその並び（名前のリンクの当たりを面いっぱいに広げる。リンクは 1 つのまま）、カードの形の選択肢（radio のまま、説明・値段・色の見本を持てる） |
| `toast` `ToastHost` | 残り時間のメーターつきのトースト |
| `Button` `ButtonLink` `IconButton` `CopyButton` `Badge` `Avatar` `AvatarGroup` `Kbd` `Divider` | ページの上（モーダルの外）で使うボタンと印 |
| `Card` `Stat` `EmptyState` `DescriptionList` `Timeline` `Progress` `Spinner` `Skeleton` `Banner` | 器・数・進み具合・知らせ |
| `Tabs` `Accordion` `Tooltip` `Popover` `Menu` `ContextMenu` `Breadcrumbs` `Pagination` `Steps` | 行き来の部品と、起点の脇や右クリックした位置に出る部品 |
| `PageHeader` `DataTable` `CommandPalette` | ページの見出しの帯・データの表（並べ替え・行の選択・まとめての操作）・コマンドパレット（⌘K） |
| `LineChart` `BarChart` `DonutChart` `Sparkline` `BarList` `Gauge` | 依存なしで SVG と HTML で描くグラフ。点をキーでたどって値を読み上げ、元データを表で開け、色はテーマに従う |
| `ScatterChart` `RadarChart` `Heatmap` `WaterfallChart` `ParetoChart` `FunnelChart` `FishboneDiagram` `GanttChart` | 分析の図。散布図と泡・レーダー・ヒートマップ（矢印で升をたどる表）・ウォーターフォール・パレート図・ファネル・特性要因図（フィッシュボーン）・ガントチャート（土日と祝日の地と今日の線）。どれも名前と説明を持ち、値を読み上げる |
| `Carousel` | 指でも、前へ・次へ・点でも送れるカルーセル。自動再生は止めるボタンを先頭に置き、ポインタやフォーカスが乗ると止まる |
| `ChatThread` `ChatComposer` `TypingIndicator` `ChatSuggestions` | 人どうしのチャットと AI との対話。上を読んでいる間は位置を動かさず、日本語の変換中の Enter では送らず、流しながら書く回答は書き終えてから読み上げる |
| `Tour` | 画面の上の部品を 1 つずつ指して、使い方を順に見せるツアー。スクリムに穴を開けて的を見せ、パネルを的のそばに置き、手順が変わるたびに読み上げる。モーダルの上に組んでいるので、開いている間はページが止まり、フォーカスは中を巡る |
| `QrCode` | 文字列（URL・認証アプリの設定・券の番号など）を、その場で QR コードの絵にする。依存なしで、中身を外のサービスへ送らない。型番 1〜40、誤り訂正は 4 段。色は、配色がダークでも強制カラーでも、白の地に黒のまま（反転すると、読めない読み取り機がある）。`qrMatrix` は、暗いセルの並びを返す（canvas や PDF に自分で描くとき） |
| `Barcode` | 番号や文字列を、その場で 1 次元のバーコードの絵（SVG）にする（商品の JAN コード、注文番号、会員証、チケット）。依存なし。EAN-13・EAN-8（JAN）と Code 128。EAN は、検査の数字を足す・確かめる。Code 128 は、数字の並びを詰めて短くする。棒の下に、同じ中身を字で出す。白の地に黒のまま（ダークでも、強制カラーでも）。`barcodeBars` は、棒の並びを返す（自分で描くとき・値を確かめるとき） |
| `DiffView` | 2 つの文字列の違いを、行ごとに見せる（規約や設定の変更の確認、文書の履歴、監査ログの変更前後）。依存なし。足した行と消した行を、地の色と印（+ / −）と読み上げの言葉で示し、行の中で変わった語も塗る。離れた行は省いて、ボタンで全部を出せる。`diffLines` は、行の並びを返す（自分で描くとき） |
| `SignaturePad` | 枠の中を、指・ペン・マウスでなぞって署名する欄（電子契約・受け取りのサイン・同意）。依存なし。値は、枠に対する割合で持つ線の並びで、画面の大きさに依らない。キーボードでも書ける（矢印キーと Space）。1 本ずつ戻す・全部を消す。`signatureSvg` は、線を 1 枚の SVG の文字列にする（サーバーでも動く） |
| `Countdown` | 終わりの時刻までの残りを、1 秒ごとに数える（セールの終了、予約枠の確保、再送までの待ち時間）。単位ごとの升か、文の中に置ける時計の形（9:59）。升の数は、残りが減っても変わらない。毎秒は読み上げず、節目（残り 10 分・1 分など）と終わりだけを知らせる。0 になると `onComplete` を呼ぶ。サーバーでも描け、hydration で食い違わない |
| `SeatMap` | 映画館・ホール・乗り物の席を、並びのまま見せて選ぶ（通路、埋まっている席、料金の区分、選べる数の上限）。矢印で隣の席へ移り、Space で選ぶ。区分は色だけに頼らず、字と読み上げにも出す。広い表は横に送る |
| `Poll` | 問いと選択肢を出して、投票したら、同じ器が結果に替わる（1 つだけ・いくつでも、締め切り）。投票の前は結果を見せない。結果は、名前・票の数・割合を字で出し、帯は字の下に引く。自分の投票は、色だけでなく、印と読み上げでも示す |
| `TransferList` | たくさんの項目から、いくつかを選んだ側へ移す。2 つの一覧と、間のボタン（権限・表に出す列・配信先）。一覧は Tab で 1 回だけ止まり、Space で印を付け、Enter かボタンで移す。動かせない項目はいまある側に残り、値の並びは `items` の順 |
| `Cascader` | 階層（大分類 → 中分類 → 小分類）を順にたどって、末端を 1 つ選ぶ。階層は列で並ぶ。フォーカスはボタンに置いたまま、↑ ↓ で列の中を動き、→ ← で階層に入り・戻る。値は根からの `value` の並びで、選べるのは末端だけ |
| `CodeBlock` `TreeView` `NotificationCenter` `Checklist` | 写すボタンつきのコードの塊、矢印キーと打った文字で動くツリー、鈴から開く通知の一覧、手順を終えると次の手順へフォーカスを移すはじめのチェックリスト |
| `ScrollArea` `PageScrollbar` | 自前で描くスクロールバー。ブラウザと OS で違う形をテーマにそろえる（スクロールそのものはブラウザのまま）。モーダルの本文・一覧・チャット・表など、部品の中のスクロールも同じバー |
| `Toolbar` `SplitPane` `BottomNav` `VirtualList` | アプリの画面の土台。矢印キーで移るツールバー、仕切りを掴んで引く・キーで動かす・畳める面の分割、スマホの下の案内、何千件でも見えている行だけを描く一覧 |
| `SortableList` `KanbanBoard` | 順番を利用者が決める画面。つまみを掴んで引く・つまみのメニュー・Alt + 矢印キーのどれでも動かせる並べ替えの一覧と、カードを列の間で動かすかんばん。動かした後の位置を読み上げる |
| `Scheduler` | 予定を日付と時刻の上に並べる画面。月・週・日・一覧の 4 つの表示を切り替え、予定を掴んで引く・下の端を引いて長さを変える・Alt + 矢印キーのどれでも動かせる。空いている時間帯を選べ、動かした後の日時を読み上げる |
| `FileBrowser` `UploadList` | ファイルの画面。同じファイルとフォルダを表か格子で出す一覧（フォルダが先。名前を押して開く・選ぶ・項目ごとの操作のメニュー。ファイルを引いている間だけ落とす受け皿を重ねる）と、送っている途中のファイルの一覧（全体のまとめの読み上げ・ファイルごとの進捗・ファイルの名前を持つ「やめる」「もう一度」「取り除く」のボタン） |
| `parseCsv` `toCsv` `decodeCsv` `readCsvFile` | CSV の読み書き。読む側は引用符の中の区切りと改行を読み、区切り（カンマ・タブ・セミコロン）と文字コード（UTF-8・Shift_JIS・UTF-16）を見分ける。書き出す側は BOM と CRLF を付け、式に見える欄を表計算ソフトで式として実行させない |
| `ChatWidget` | サイトの右下のチャットボット。丸い起点のボタンから、モーダルではない小窓を開き、右側の面へ広げられる。スマートフォンの幅では画面いっぱいのシート |
| `SiteProvider` `SignInPage` `SignUpPage` `TwoFactorPage` `ForgotPasswordPage` `ResetPasswordPage` `VerifyEmailPage` `SignOutPage` | ログインとアカウントのページ（`templates.css`） |
| `AuthDialog` `EmailFirstPage` `MagicLinkPage` `PhoneSignInPage` `QuickSignUpPage` `RegistrationWizardPage` `PasskeyPromptPage` `AccountChooserPage` `ReauthDialog` `GuestAccountCard` | ログインと登録の入口の形。ヘッダから開く窓、メールアドレスを先に聞くログイン、パスワードを使わないメールのリンクと SMS、メールアドレスだけの仮登録と保存しながら進む本登録の手順、パスキー、アカウントの選択、本人確認とログインの期限切れ、ゲストで買った後のアカウント作成 |
| `RegistrationPresetPage` `REGISTRATION_PRESETS` `OccupationField` `PurposeField` `PepsField` `TaxResidencyField` `UsPersonField` `DeclarationField` `MyNumberField` `CompanyFields` `IdentityMethodField` `GuardianFields` `MarketingConsentField` | 業種ごとの本登録。メールアドレスだけの仮登録の後、取引の前までに法令が求める手順と欄を、15 の業種（銀行・証券・暗号資産・送金・カード・通販・酒類・法人向け・買取・オンライン診療・マッチング・求人・賃貸・チケット・携帯電話）ごとに組み、なぜ聞くかを根拠の法令で示す。未成年の保護者の同意・年齢の下限・本人確認の方法（施行日で切り替わる）も業種に合わせる。2026 年 10 月時点の目安で、法的な助言ではない |
| `OrderReviewPage` `CookieConsent` `ExternalTransmissionList` `CancelSubscriptionPage` | 購入と同意。特定商取引法 12 条の 6 の最終確認画面（表示事項を見出しのある節に並べる）、「すべて許可する」と「必要なものだけ」を同じ重さで並べる Cookie と外部送信の同意の帯（種類ごとに選べる窓つき）、電気通信事業法 27 条の 12 が公表を求める送信先の一覧、理由・提案（1 度だけ）・確認の順に進み、出口を隠さない解約の手続き。2026 年 10 月時点の目安で、法的な助言ではない |
| `ProductListPage` `ProductDetailPage` | 商品の一覧と詳細。一覧は、絞り込み（狭い幅では「絞り込み」のボタンから開く面）・件数・並べ替え・商品の並び・ページ送り。詳細は、写真（押すとビューア）・選ぶもの・数量・在庫・カートに入れる・説明・仕様・レビュー・関連する商品。商品のデータ、絞り込みと並べ替えの計算、カートは利用側に残す |
| `CartPage` `CheckoutPage` `OrderDetailPage` | 買うためのページ。カートは、商品の一覧（数量・削除）・金額・クーポン・注文の手続きへのボタン。注文の手続きは、連絡先・お届け先（郵便番号から引ける。登録済みのお届け先から選べる）・配送の方法・お支払いの方法を 1 枚で聞き、注文の内容を出し続けて、最終確認（`OrderReviewPage`）へ進む。注文の詳細は、注文番号・状態・お届けの状況（手順と追跡）・商品・金額を、最終確認と同じ形で見返せる。カートの中身、送料と割引の計算、決済（カードの番号は受け取らない）、注文の保存は利用側に残す |
| `TimeSlots` `BookingPage` `BookingDetailPage` `toICalendar` | 予約のための部品とページ。時刻の枠は、決まった時刻の候補から 1 つを選ぶ radio の束（値は 24 時間の `HH:mm`。見せ方は言語の慣習。埋まっている枠は消さずに残す）。予約の申し込みは、メニュー・担当・日付（カレンダー）・時刻（枠）・お客様の情報を 1 枚で聞き、予約の内容を出し続ける。値が変わるたびに知らせるので、その日の枠を渡し直す。予約の詳細は、予約番号・状態・日時（時間帯の名前を添える）・場所・変更とキャンセルの決まりを並べ、予定表のファイル（.ics）を受け取れる。`toICalendar` は、その中身（RFC 5545）を返す。空きの枠、予約の保存、確認のメール、支払いは利用側に残す |
| `TableOfContents` `ArticleCard` `ArticleGrid` `ArticleListPage` `ArticlePage` `DocsPage` `richTextOutline` | 読むための部品とページ。目次は、ページの中の見出しへのリンクを並べた案内で、いま読んでいる節を `aria-current="location"` で示し、リンクを押すと見出しへフォーカスを移す（本文が器の中で送られるときも追う）。記事のカードは、絵・カテゴリー・題・抜き出し・書いた人・公開日・読む時間を 1 枚にまとめ、題のリンクの当たりをカードいっぱいに広げる。記事の一覧は、カテゴリーの案内・先頭の 1 本・カードの並び・ページ送りを出す。記事は、読みやすい行の長さの本文に、目次・タグ・書いた人の紹介・前後の記事・関連する記事を添える。ドキュメントは、横の案内・本文・目次を並べ、パンくずと前後のページを案内の並びから作り、狭い器では案内を横の面に畳む。`richTextOutline` は、リッチテキストの本文から見出しを取り出し、目次にできる形で返す。記事のデータ、本文、ページ分け、検索は利用側に残す |
| `ReactionButton` `Post` `CommentThread` `FeedPage` `PostDetailPage` `ProfilePage` | コミュニティの部品とページ。数つきの切り替えボタンは、いいね・リポスト・ブックマークを `aria-pressed` で伝え、押した状態を色・印の塗り・数の太さで示す。投稿は、書いた人・日時（「5 分前」）・本文・絵と、渡した操作だけのボタンを 1 つにまとめる。コメントのスレッドは、返信を入れ子の一覧にし、返信の欄を開く・送る・閉じるの間、フォーカスを受け渡す。フィードは、新しい投稿を勝手に差し込まず、続きをボタンで読み込む。投稿の詳細は、投稿とコメントを出す。プロフィールは、フォローのボタンが、押すと起きることを言葉で伝える。投稿のデータ、保存、通知は利用側に残す |
| `HeroSection` `FeatureSection` `TestimonialSection` `CtaSection` `WaitlistForm` `WaitlistPage` | ランディングの節と順番待ち。ヒーローは、短い言葉・ページの `h1`・説明・強いボタン 1 つ・注記・絵を読む順に置き、広い器では絵が文の横へ回る。機能の節は一覧で、題そのものがリンクになる（「詳しく見る」を繰り返さない）。事例の節は、声を `figure` と `blockquote` で書き、ロゴは会社の名前を代わりの文にした一覧にする。行動を促す節だけ、地に色がある。順番待ちはメールアドレスだけを聞き、登録できたらフォームが結果（返せば順番も）に替わって、フォーカスを受け取る。動く物・勝手に切り替わる物・数え上がる数字は無い。文言、絵、登録の保存は利用側に残す |
| `ArticleFeedback` `NpsSurvey` `HelpCenterPage` `TicketListPage` `TicketDetailPage` | サポートの部品とページ。「役に立ちましたか」の問いは、問いを名前にした束の「はい」「いいえ」で、答えるとお礼に替わってフォーカスを受け取る（「いいえ」の後にだけ、問い合わせへのリンクを出せる）。アンケートは 0〜10 の 11 個のラジオで、初めは選ばず、点数に色を付けない。ヘルプセンターは、検索・カテゴリーの一覧・よく読まれている記事・問い合わせへの誘い。問い合わせの一覧は、状態を色だけでなく言葉で書き、読んでいない返信を印で示す。詳細は、やりとりを `article` の一覧で出し、返信が送れなかったら書いた文を残す。「解決済みにする」と「再開する」は、同じ場所の 1 つのボタンが替わる。答えや問い合わせの保存、集計は利用側に残す |
| `ImageCropper` `renderImage` `cropPixels` | 画像の切り抜き・回転・反転。絵の上の枠を掴んで動かし、角と辺のつまみで大きさを変える。枠とつまみはボタンで、矢印キーでも動く（Shift で大きく）。引かずに操作する手段として、位置と大きさの数値の欄を持つ。`aspect` で比率を固定し、`shape="round"` で丸く見せる。回転は 90 度ずつ。値は、回して反転した後の絵に対する割合なので、絵の画素数や画面の大きさに依らない。`renderImage` は、切り抜き・回転・反転を Canvas 2D で画素に適用して `Blob` を返し、`cropPixels` は画素の範囲を返す（サーバーで切り抜くとき）。依存は足していない |
| `ImageAdjustPanel` `ImageFilterPicker` `ImagePreview` `ImageHistogram` | 写真の色の調整とフィルター。`ImageAdjustPanel` は、明るさ・コントラスト・彩度・色温度・色かぶり・フェード・セピアのスライダー（ネイティブの range）。`ImageFilterPicker` は、編集している絵にフィルターを掛けた見本を並べる（ネイティブの radio。組み込みは 7 つで、自分のフィルターも足せる）。`ImagePreview` は、切り抜き・回転・反転・調整・フィルターを、画素を作り直さずにその場で見せる。`ImageHistogram` は明るさの分布を描き、`readImageHistogram` が数える。調整は 1 画素ごとの一次式（色の行列）だけにして、画面（SVG のフィルター）と書き出し（`renderImage` の `adjustments` / `filter`）で同じ行列を掛けるので、見えているものがそのまま書き出される。依存は足していない |
| `LayerPanel` `MaskPainter` | 写真のレイヤーとマスク。`LayerPanel` は、レイヤーを選ぶ・表示を切り替える・ロックする・並べ替える（掴んで引く・メニュー・Alt + 矢印）・名前をその場で変える・不透明度を変える。値は利用側が持ち、変えるたびに、変えた後の並びと、何が変わったかを知らせる。`MaskPainter` は、絵の上をブラシでなぞって範囲を塗る（生成 AI の描き直しで、直す所を決める）。ブラシと消しゴム・太さ・元に戻す・やり直す・すべて消すを持ち、矢印キーと Space / Enter だけでも塗れる。値は絵に対する割合で持つ線の並びなので、絵の画素数に依らない。重ねた絵は `flattenLayers`、マスクは `renderMask`（塗った所が白・ほかが黒。入れ替えと透明も選べる）で書き出す。依存は足していない（Canvas 2D） |
| `PhotoEditorPage` | 写真の編集のページ。切り抜き（回転・反転）・色の調整・フィルターを、タブで切り替えて 1 枚の写真に掛ける。編集は値（`PhotoEdits`）で持ち、画素は保存のときにだけ作るので、見えている絵が、そのまま保存される。元に戻す・やり直すを持ち、同じスライダーや枠を続けて動かした分は 1 回で戻る。比率の選択は、それで変わった枠と一緒に戻る。「元の色を見る」は、切り抜きを残したまま、調整とフィルターを掛ける前の絵と見比べる。保存のときに、書き出した絵（`Blob`）と編集の値を `onSave` に渡す。`error` が返るか、絵を書き出せなかったら、理由をページの上に出して、編集は残す |
| `GenerationQueue` `ThumbnailGrid` | 生成 AI の制作画面の部品。`GenerationQueue` は、頼んだ生成を 1 行ずつ並べる待ち行列。名前・補足・段階（待機中・割合・完了・失敗）と進捗の線を出し、全体のまとめ（「残り 2 件、1 件が失敗」）を読み上げる。やめる・やり直す・取り除くのボタンは、名前に行の名前を持つ。部品は生成しない（中身と進み具合は利用側が渡す）。`ThumbnailGrid` は、絵を升目に並べる一覧。升の数は器の幅で決まり、説明と絵ごとの操作は絵の下に置く。`onOpen` を渡すと、絵は押せるボタンになる。操作で絵が消えたら、フォーカスを同じ位置の絵へ移す |
| `GenerationStudioPage` | 画像の生成のページ。プロンプトと設定（大きさ・枚数・シード・入れたくないもの）のフォーム、待ち行列、結果の一覧を 1 つにまとめる。ページは生成しない（API を持たない）。「生成する」で値を `onGenerate` に渡し、待ち行列（`jobs`）と結果（`results`）は利用側が渡す。プロンプトが空なら、送らずに欄へ戻す。プロンプトと設定は、送った後も残す。結果の絵を押すと、ビューアで大きく見られる。絵ごとの操作は `resultActions` で渡す |
| `InpaintPage` | 絵の一部を描き直すページ（インペイント）。絵の上で範囲を塗り、プロンプトを書いて「描き直す」。ページは生成しない（API を持たない）。プロンプトと塗った範囲を `onGenerate` に渡し、描き直した絵（`result`）は利用側が渡す。範囲を塗っていないとき・（既定では）プロンプトが空のときは、送らない。`result` が届くと、前後の比較と「この絵にする」「戻って直す」に替わる。戻っても、塗った範囲とプロンプトは残る |
| `VideoEditorPage` | 動画の編集のページ。試写・素材と字幕の面・タイムライン・字幕の編集を、1 つの値（`VideoProject`: トラックとクリップ・字幕・マーカー）と履歴でまとめる。ページは動画を合成しない。値は「どの素材の、どこからどこまでを、いつ出すか」の表で、保存で `onSave` に渡す（書き出すのは利用側）。クリップを動かす・切る・足す・消す、字幕をタイムラインの上で動かす、マーカーを付けて直す、元に戻す・やり直す、ができる。素材の分かっているクリップは、素材の外へは伸ばせない。試写には、編集している字幕を重ねる |
| `AudioEditorPage` | 音の編集のページ。タイムライン・ミキサー・素材の一覧を、1 つの値（`AudioProject`: トラックとクリップ・トラックごとの音量・パン・ミュート・ソロ・全体の音量・マーカー）と履歴でまとめる。ページは音を鳴らさない。値は「どの素材の、どこからどこまでを、いつ、どの音量で鳴らすか」の表で、保存で `onSave` に渡す（鳴らす・書き出すのは利用側）。再生位置（`currentTime`）・再生しているか（`playing`）・メーターの音の大きさ（`levels`）は、利用側が渡す。クリップを動かす・切る・足す・消す、音量の釣り合いを取る、マーカーを付けて直す、元に戻す・やり直す、ができる。素材に音の山があれば、クリップに波形を描く |
| `TwoFactorSetupPage` | 2 段階認証の登録のページ（認証アプリ）。設定（`otpauth://` の URI）をその場で QR コードにし、鍵を外のサービスへ送らない。読み取れない人のために、同じ鍵を字でも出し、同じ端末のアプリで開くリンクも置く。コードを確かめたら、バックアップコードを見せる（コピーと、ファイルへの保存） |
| `InvoicePage` | 1 通の請求書を読むページ。番号と日付・請求先と請求元（登録番号）・明細・税率ごとの対象額と税額を並べる。税額は計算せず、発行する側が計算した値をそのまま書く。軽減税率は、その行の税率の横に言葉で書く。日本の適格請求書（インボイス）の記載事項を、渡した値で満たせる |
| `Waveform` `readAudioPeaks` | 音声の波形と、範囲の選択。`Waveform` は、山（`peaks`、0〜1 の数の並び）を棒で描き、その上に再生位置と範囲を重ねる。`onSeek` を渡すと波形の全体が再生位置のスライダーになり、`selection` か `onSelectionChange` を渡すと範囲の 2 つの摘みが出る（どれもキーで動かせ、時間を読み上げる）。部品は音声を鳴らさず、解きもしない（位置と山は利用側が渡す）。`readAudioPeaks` は、ブラウザで音声のファイルを解いて、山と長さを返す |
| `MediaTimeline` | 複数トラックのタイムライン（動画・音声の編集）。トラック（`tracks`）ごとの一覧にクリップを時間の順に並べる。渡すものでできることが決まる: `onSelect` で選べ、`onClipChange` で動かせ（掴んで引く・別のトラックへ移す・Alt + 矢印）、選んだクリップの両端の摘みで長さを変えられ、`onClipSplit` で再生位置で分けられ、`onSeek` で目盛りの帯が再生位置のスライダーになる。拡大と縮小のボタンつき。同じトラックのクリップは重ならない（いちばん近い空きへ寄せる）。`markers` を渡すと、目盛りの下にマーカーの段が出る（`onMarkerSelect` で押せ、`onMarkerChange` で動かせ、`onMarkerAdd` で再生位置に付けられる）。クリップに音の山（`peaks`）を付けると、名前の下に波形を描く。部品は `tracks` も `markers` も書き換えず、結果を知らせるだけ（再生も、書き出しもしない） |
| `Mixer` | ミキサー。チャンネル（`channels`）を横に並べ、それぞれに、音量（縦のフェーダー）・パン・ミュート・ソロ・メーターを持たせる。値を渡した操作だけが出る（`pan`・`muted`・`solo`・`level`）。変えるたびに `onChannelsChange(next, { id, kind })` で知らせる。部品は値を持たず、音も鳴らさない。`mixerGain(channel, channels)` が、ミュートとソロを踏まえた音量を返す |
| `LevelMeter` | レベルメーター（`role="meter"`）。振れ（`level`。0〜1）を dB（-60〜0）に直して、棒の長さと読みにする。1 以上は「音割れ」と読み、色を変える。2 つ渡すと左右の 2 本。縦にも置ける |
| `CaptionEditor` | 字幕の編集。時間つきの行（`cues`。開始・終了・本文）を一覧で直す。時間の欄は「1:23.4」の形で、フォーカスを外すか Enter で読み取り、↑↓ で刻み 1 つぶん動く。終了が開始より後でない行は誤りに、前の行に重なる行は知らせにする。`currentTime` に出ている行に印を付け、`onSeek` で「ここへ移動」が出る。変えるたびに `onCuesChange(next, { id, kind })` で知らせる。`parseCaptions(text)` と `formatCaptions(cues, format)` が、WebVTT と SRT を読み書きする |
| `ErrorPage` `MaintenancePage` `ServiceStatusPage` `DocumentPage` `FaqPage` `PricingPage` `ContactPage` `ChangelogPage` `SearchPage` | エラー・メンテナンス・公開ページ |
| `AppShell` `SettingsPage` `MembersPage` `BillingPage` `OnboardingPage` `InviteAcceptPage` `ChatPage` `AssistantPage` `MailboxPage` `ApiKeysPage` `AuditLogPage` `NotificationSettingsPage` `ResourceListPage` `ResourceDetailPage` `ResourceFormPage` `DashboardPage` `FileManagerPage` `ImportPage` | アプリの枠と、その中のページ |
| `GassanProvider` | 文言の差し替え（既定は日本語、`englishLabels` も同梱）と、折り返しの切り替え（`lineBreak`） |
| `Phrase` `splitPhrases` | 自分の UI の日本語・中国語・韓国語にも同じ折り返しを効かせる（gassan の部品の中では既定で効いている） |

フォーム部品には `Modal` を付けない中立の名前（`Field`・`Input`・`Select`・`Calendar` …）もあり、ページの上でもそのまま使える。
入力部品は中身がネイティブの要素で、`Modal.Field` の render prop をそのまま広げて受ける。
選択肢の束（ラジオ・複数チェック・評価・2 つ摘みのスライダー）は `label` ではなく `Modal.Fieldset`（`fieldset` / `legend`）で名前を付ける。
一覧とカレンダーは popover API で top layer に出し、開いているときの Esc は一覧だけを閉じる。
gassan に無い部品（複数選択のコンボボックスなど）は、ほかのライブラリの部品を同じように包む。例は [`docs/control-recipes.md`](./docs/control-recipes.md)。

```tsx
<Modal.Field label="配送方法">
  {(control) => <Modal.Select {...control} value={shipping} onValueChange={setShipping} options={SHIPPING} />}
</Modal.Field>

<Modal.Fieldset label="価格帯">
  <Modal.RangeSlider value={price} onValueChange={setPrice} min={0} max={10000} step={500} showValue />
</Modal.Fieldset>
```

```tsx
<Modal.Chart
  label="月別の売上（万円）"
  summary="3月が最大の120万円。4月以降は100万円前後で横ばい。"
  data={<Modal.Table label="元データ"><table>{/* … */}</table></Modal.Table>}
>
  <MyBarChart />  {/* SVG / canvas / 任意のライブラリ。既定で aria-hidden */}
</Modal.Chart>
```

```tsx
import { LineChart } from '@genelab/gassan';

<LineChart
  label="月ごとの売上"
  description="売上は 3 月が最大。"
  data={[
    { month: '1月', revenue: 1180, cost: 820 },
    { month: '2月', revenue: 1240, cost: 850 },
    { month: '3月', revenue: 1520, cost: 900 },
  ]}
  x="month"
  series={[
    { key: 'revenue', label: '売上' },
    { key: 'cost', label: '費用' },
  ]}
  area
  table
/>
```

---

## `data-*` の受け渡し

すべてのコンポーネントが `data-*` をホスト要素へそのまま渡す。E2E の選択子に使える。

```tsx
<Modal.Root data-testid="confirm" open={open} onOpenChange={setOpen}>
  <Modal.Footer>
    <Modal.Button variant="primary" data-testid="confirm-ok">OK</Modal.Button>
  </Modal.Footer>
</Modal.Root>
```

2 つだけ通らないものがある。どちらも**黙って捨てずに開発時の警告を出す**。

| 渡したもの | どうなるか | 代わりに |
|---|---|---|
| `data-kind` など gassan が内部で使う名前 | 無視される（内部状態が壊れるため） | 別の名前を使う |
| `aria-label` など `data-` 以外のハイフン付き prop | 無視される | 名前は `label` か `Modal.Title`、説明は `aria-describedby` |

TypeScript はハイフンを含む JSX 属性名を過剰プロパティ検査から外すので、
**これらは型エラーにならない。** 型で止められない以上、実行時に黙らせない。

---

## シートと段（ディテント）

`placement="sheet"` は下から出るパネルになる。`detents` を渡すと、その高さで止まる。

```tsx
<Modal.Root
  open={open}
  onOpenChange={setOpen}
  placement="sheet"
  swipeToDismiss
  detents={['peek', 'half', 'full']}
  defaultDetent="half"
  onDetentChange={(d) => console.log(d)}
>
  <Modal.Handle />
  <Modal.Header>
    <Modal.Title>経路</Modal.Title>
  </Modal.Header>
  <Modal.Body>{/* … */}</Modal.Body>
</Modal.Root>
```

決めごとが3つある。

1. **速い下フリックは閉じない。1 段下げる。** 段がある以上、利用者は「少し縮めたい」つもりで投げる。
   閉じるのは、最下段からさらに下へ投げたときだけ。
2. **つまみはドラッグ専用にしない。** 段があるときは `role="slider"` になり、
   矢印キー・Home / End・クリックでも段を移れる。ドラッグできない人の経路を消さない。
3. **段を指定しなければ、今までどおり内容なりの高さ。** つまみは飾り（`aria-hidden`）に落ちる。
   動かせないものを操作子として読み上げさせない。

行き先の判定は `resolveDetents` / `snapToDetent` という純粋関数に切り出してある（単体で import できる）。

---

## 命令的 API

```tsx
const modals = useModals();
const ok = await modals.confirm({ title: '削除しますか', tone: 'danger' });
```

アプリのルートに `<ModalHost />` を1つ置く。同時に2枚要求しても1枚ずつ順に出る。

---

## ブラウザ要件

`<dialog>` `showModal()` `@starting-style` `transition-behavior: allow-discrete` `:has()` `@container`
を使う。いずれも Baseline（`<dialog>` は 2022 年、その他は 2023〜2024 年）。

退出アニメに使う CSS の `overlay` だけは **MDN 上 Limited availability（Baseline ではない）**。
そのため gassan は JS の fallback を持つ。閉じる要求を受けたら `data-exiting` を付けて dialog を開いたまま退出状態を描き、
`--g-dur-out`（`prefers-reduced-motion` なら待たない）後に `close()` する。
`onExited`・中身のリセット・フォーカス復帰・スクロールロック解除は、すべて `close()` の後に行う。

`requestClose()` は Baseline 2025、`closedby` は Limited availability。どちらも使わず、
`cancel` を止めて自前の `requestClose(reason)` に集約している（詳細は [`docs/library-landscape.md`](./docs/library-landscape.md)）。

古い環境では「アニメーションしないモーダル」に劣化するだけで、開閉とアクセシビリティは保たれる。

---

## 開発

```bash
npm install
npm run dev              # examples/react のデモ（Vite）。実機検品の台
npm run site:dev         # ドキュメントサイトを手元で開く（http://localhost:5180）
npm run site:build       # サイトを site/dist に書き出す（npm run site:preview で確認）
npm run verify           # typecheck → lint → test → trace → docs → build → dist / SSR / pack 検品
npm run check:consumer   # tarball を実インストールして外から検証（ネットワークが要る）
```

ドキュメントサイトは `site/` にある。仕様書・追跡表・検証レポート・`src` の型定義を
ビルド時に読み込んで表と API を組み立てる（`site/plugins/gassan-data.ts`）。
デモのコード表示は、動いているデモのファイルそのもの（`?raw`）なので、見本とコードがずれない。
`main` に push すると GitHub Actions がビルドして GitHub Pages に公開する。

`examples/css-check.html` はブラウザで直接開ける。
top layer・退出アニメ・スクリムの濃度など、jsdom では確かめられない層を目視するためのページ。

検証済みの範囲と、検証していない範囲は [`VERIFICATION.md`](./VERIFICATION.md) に分けて書いてある。
**「テストが緑である」ことと「保証されている」ことは別物**なので、
ブラウザでしか確かめられない18項目は同ファイルの第3節に切り出してある。

変更履歴は [`CHANGELOG.md`](./CHANGELOG.md)、v1.0 までの公開計画は [`ROADMAP.md`](./ROADMAP.md)。

---

## ライセンス

MIT。全文は [`LICENSE`](./LICENSE)。
