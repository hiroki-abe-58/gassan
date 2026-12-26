/**
 * 配布物の検品。
 *
 *   node scripts/check-dist.mjs
 *
 * CI の品質ゲートとして使う。
 *  - "use client" が両フォーマットの先頭にあるか（App Router で必須）
 *  - 公開 API が期待どおり生えているか
 *  - gzip 後のサイズが予算内か
 *
 * サイズ予算は「気づかないうちに膨らむ」ことを防ぐためのもので、
 * 超えたら即悪ではない。超えたときに理由を説明できる状態を保つのが目的。
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

/*
 * 2026-10-18 に 22 / 22 / 6 KB から引き上げた。入力部品 18 個（I-01〜I-15）を本体に入れたため
 * （利用者の判断。別の入口に分けない）。増えた分は JS が約 11 KB・CSS が約 3 KB（どちらも gzip、未圧縮の dist）。
 * 名前つき import でモーダルの部品だけを使うアプリには、入力部品は tree shaking で載らない。
 * Modal 名前空間は全部品を参照するので、Modal.* で書くアプリには全部載る。
 * 同日、JS を 34 → 35 KB に引き上げた。折り返しの崩れの洗い出し（§10-33）で、Phrase に要素の境目の扱い・
 * keep-all が残す改行の糊・長い文節の切れ目を足したため（約 2 KB）。Phrase は全部品が使うので tree shaking では落ちない。
 * 2026-10-22、JS を 35 → 36 KB に引き上げた。動きの段（V-01〜V-08）で、ポップアップの退出を待つ処理・
 * セグメントの板を測るフック・Provider の器を足したため（約 0.8 KB）。Popup は一覧とカレンダーが共有するので、
 * 入力部品を使うアプリには載る。
 * 同日、JS を 36 → 43 KB、CSS を 9 → 11 KB に引き上げた。カレンダー（I-16〜I-19）で、日本の祝日の計算と
 * 名前の表（日本語・英語）・共有の月の表（月と年の一覧・期間・印）・DateRangePicker・Calendar・RangeCalendar を
 * 足したため（JS 約 6 KB・CSS 約 1.2 KB）。日本語の既定の文言（japaneseLabels）が祝日を引くので、
 * 祝日の計算は labels を使う全部品に載る（名前の表のうち英語の分も一緒に載る。分けると API が割れるので分けない）。
 * 同日、JS を 43 → 45 KB に引き上げた。時刻の選択（I-20）で、時・分・午前午後の列とキー操作を足したため（約 2.8 KB）。
 * 2026-10-23、JS を 45 → 49 KB、CSS を 11 → 12 KB に引き上げた。トースト（N-01〜N-08）で、store とホスト・
 * 残り時間のメーター・払って閉じる操作・モーダルの中への移動・出入りの動きを足したため（JS 約 3.4 KB・CSS 約 1.1 KB）。
 * トーストは名前つき import（toast / ToastHost）でだけ使うので、使わないアプリには tree shaking で載らない。
 * 同日、JS を 49 → 53 KB、CSS を 12 → 14 KB に引き上げた。ページの部品 18 個（U-01〜U-16）と、フォーム部品の
 * 中立の名前を足したため（JS 約 4.2 KB・CSS 約 2.2 KB）。部品は Modal 名前空間に入れていないので、使わない部品の JS は載らない。
 * 同日、JS を 53 → 60 KB、CSS を 14 → 16 KB に引き上げた。ページの部品の 2 段目（U-17〜U-24）とタグの入力・パスワードの強さ
 * （I-21 / I-22）を足したため（JS 約 7.2 KB・CSS 約 2.4 KB）。タブ・アコーディオン・ツールチップ・ポップオーバー・メニュー・
 * パンくず・ページ送り・ステップは Modal 名前空間に入れていないので、使わないアプリの JS には載らない。
 * 同日、JS を 60 → 80 KB に引き上げ、templates.css に 4 KB の予算を置いた。ページのテンプレート（P-01〜P-11）の
 * 14 ページ・外枠・送信の流れ・日本語と英語の文言を足したため（JS 約 19 KB）。テンプレートは名前つき import でだけ使い、
 * Modal 名前空間からも参照しないので、使わないアプリの JS には載らない（minify した束で、Modal だけを使うアプリに
 * テンプレートの文言が 1 つも無いことを確かめた）。見た目は templates.css に分けたので、読み込まない限り CSS も増えない。
 * 同日、JS を 80 → 84 KB、CSS を 16 → 18 KB、templates.css を 4 → 5 KB に引き上げた。横から出る面（C-13）・ページの見出しの帯
 * （U-25）・データの表（U-26。並べ替え・行の選択・選んだ行への操作・骨組み）・アプリの枠（P-12）を足したため（JS 約 3.9 KB・
 * CSS 約 0.8 KB・templates.css 約 0.6 KB）。表とアプリの枠は名前つき import でだけ使うので、使わないアプリの JS には載らない。
 * 同日、JS を 84 → 93 KB に引き上げた。アプリの中のページ（P-13〜P-17。設定・メンバー・料金と請求・はじめの設定・
 * 招待を受ける）の 5 ページと、その日本語と英語の文言を足したため（JS 約 11 KB）。これも名前つき import でだけ使う。
 * 同日、JS を 93 → 96 KB に引き上げた。コマンドパレット（U-27。絞り込み・並べ方・開くキー・読み上げ）と文言を足したため
 * （JS 約 2.3 KB・CSS 約 0.4 KB）。使わないアプリの JS には載らない。
 * 2026-10-24、JS を 96 → 106 KB、CSS を 18 → 21 KB に引き上げた。グラフ（Q-01〜Q-12。折れ線と面・棒・ドーナツ・
 * 小さな推移・順位の棒・メーターと、目盛り・線の形の計算）を足したため（JS 約 9.3 KB・CSS 約 2.3 KB）。グラフは名前つき import
 * でだけ使うので、使わないアプリの JS には載らない（minify した束で、Modal だけを使うアプリにグラフのコードが無いことを確かめた）。
 * 同日、JS を 106 → 110 KB に引き上げた。カルーセル（U-28 / U-29。前へ・次へ・点・自動再生と、モーダルのギャラリーと共有にした
 * scroll-snap の位置の読み取り）を足したため（JS 約 2.3 KB・CSS 約 0.6 KB）。使わないアプリの JS には載らない。
 * 同日、JS を 110 → 114 KB、CSS を 21 → 22 KB に引き上げた。会話（E-01〜E-08。メッセージの列・入力欄・入力中の印・
 * 質問の例と、日本語と英語の文言）を足したため（JS 約 3.5 KB・CSS 約 1.3 KB）。使わないアプリの JS には載らない。
 * 同日、JS を 114 → 118 KB、templates.css を 5 → 6 KB に引き上げた。会話のページ（P-18 / P-19。チャット・AI アシスタントと、
 * 一覧と中身の切り替え・日本語と英語の文言）を足したため（JS 約 3.6 KB・templates.css 約 0.75 KB）。名前つき import でだけ使う。
 * 同日、JS を 118 → 120 KB、templates.css を 6 → 7 KB に引き上げた。メール（P-20。フォルダ・一覧・読む面・まとめての操作・
 * 作成と返信のモーダル・日本語と英語の文言）を足したため（JS 約 4.6 KB・templates.css 約 0.7 KB）。メールだけが使う印は
 * 共有の ICONS に入れずにページの中に置いた（Modal だけを使う束は 17 B 減った）。
 * 同日、JS を 120 → 124 KB、CSS を 22 → 23 KB に引き上げた。コードの塊・ツリー・通知の一覧・はじめのチェックリスト
 * （U-30〜U-33）と、その日本語と英語の文言を足したため（JS 約 3.5 KB・CSS 約 1 KB）。使わないアプリの JS には載らない。
 * 同日、JS を 124 → 127 KB に引き上げた。右クリックのメニュー（U-34）と色の選択（I-23）を足したため（JS 約 3 KB・CSS 約 0.5 KB）。
 * 色の選択は入力部品なので Modal 名前空間にも入る（Modal.ColorPicker。時刻の選択と同じ扱い）。
 * 同日、JS を 127 → 130 KB に引き上げた。エラーのページ（P-05）が IANA に登録された 4xx / 5xx の 40 個すべてに見出しと説明を
 * 持つようにしたため（29 個ぶんの日本語と英語の文言。JS 約 3.5 KB）。文言はテンプレートからだけ引くので、使わないアプリの JS には載らない。
 * 2026-10-25、CSS を 23 → 24 KB に引き上げた。浮くラベル（I-24。ラベルを入力欄に重ね、フォーカスと値で浮かせる規則）を
 * 足したため（CSS 約 0.4 KB・JS 約 0.2 KB）。浮くかどうかは CSS だけで決めるので、JS はほとんど増えない。
 * 同日、JS を 130 → 134 KB、CSS を 24 → 25 KB に引き上げた。スクロールバー（U-35。ScrollArea・PageScrollbar と、ライブラリの中の
 * スクロールする所すべてに付けた自前のバー）を足したため（JS 約 3 KB・CSS 約 1 KB）。モーダルの本文と一覧も同じバーで描くので、
 * Modal だけを使う束にも載る（minify した束で 38,901 → 40,475 B）。
 * 2026-10-26、JS を 134 → 145 KB、CSS を 25 → 26 KB に引き上げた。日本の入力（I-25〜I-31。揺れをそろえる関数・ネイティブの select・
 * メール・住所・姓名・生年月日・口座の束と、日本語と英語の文言）を足したため（JS 約 11 KB・CSS 約 0.3 KB）。住所・姓名・生年月日・口座の束は
 * 名前つき export だけにして Modal 名前空間に入れず、forwardRef と先頭で作る値には @__PURE__ の注釈を付けたので、使わないアプリの JS には
 * 載らない（minify した束で、LineChart だけの束に関数と表が無いことを確かめた）。NativeSelect と EmailInput は入力部品なので
 * Modal 名前空間に入れた（Modal だけを使う束は 40,475 → 43,330 B）。
 * 同日、JS を 145 → 154 KB に引き上げた。ログインと登録の形を変えたもの（P-21〜P-30。窓のログインと登録・メールを先に聞くログイン・
 * メールのリンクとコード・仮登録と本登録の手順・SMS・パスキー・アカウントの選択・本人確認・購入の後のアカウント作成と、日本語と英語の
 * 文言）を足したため（JS 約 9 KB・templates.css 約 0.4 KB）。名前つき import でだけ使うので、Modal だけ・グラフだけの束は変わらない。
 * テンプレートの文言は 1 つの表なので、ほかのテンプレートを使う束には文言のぶん載る（MailboxPage だけの束で 46,021 → 48,771 B）。
 * 同日、JS を 154 → 181 KB、templates.css を 7 → 8 KB に引き上げた。業種ごとの登録（P-31。15 業種の手順・根拠の法令と出典・確認の画面）と
 * 欄の部品（I-32〜I-37。チェックボックスの束・職業と取引の目的・届出と表明・番号・本人確認の方法・保護者と広告メールの同意）、その日本語と
 * 英語の文言を足したため（JS 約 27 KB・templates.css 約 0.2 KB）。増えた分の大半は文言（選択肢と、なぜ聞くかの文。minify して約 50 KB）。
 * 文言は別の表（RegistrationLabels）にし、出典の URL も素の文字列にしたので、登録の部品を使わないアプリの束には載らない
 * （minify した束で LineChart だけ 25,614 B・MailboxPage だけ 48,765 B と G と同じ。Modal だけは CheckboxGroup のぶん 43,485 B）。
 * 同日、JS を 181 → 190 KB、styles.css を 26 → 29 KB に引き上げた。分析のグラフと図（Q-13〜Q-20。散布図・レーダー・ヒートマップ・
 * ウォーターフォール・パレート図・ファネル・特性要因図・ガントチャート）と、その文言を足したため（JS 約 9 KB・styles.css 約 2.7 KB）。
 * 図はどれも名前つき import なので、使わないアプリの束には載らない。GassanLabels に足した図の語（22）のぶん、どの束も約 0.37 KB 増える
 * （minify した束で Modal だけ 43,852 B・LineChart だけ 26,018 B・MailboxPage だけ 49,132 B）。
 * 同日、JS を 190 → 197 KB に引き上げた。購入と同意のテンプレート（P-32〜P-35。注文の最終確認・Cookie と外部送信の同意・
 * 送信先の一覧・解約の手続き）と、その日本語と英語の文言を足したため（JS 約 7 KB）。名前つき import でだけ使うので、グラフだけの
 * 束は変わらず、Modal だけの束は ModalSwitch に足した aria-describedby のぶんだけ増える。テンプレートの文言は 1 つの表なので、
 * ほかのテンプレートを使う束には文言のぶん載る（minify した束で Modal だけ 43,852 → 43,859 B・LineChart だけ 26,017 B・
 * MailboxPage だけ 49,132 → 51,634 B）。
 * 同日、JS を 197 → 204 KB に引き上げた。API キー・監査ログ・通知の設定（P-36〜P-38）と、アプリの中のページが共有する
 * 部品（知らせの帯・確かめる窓・探す欄）を足したため（JS 約 6.4 KB）。文言はまとまりごとに分けてあるので、ほかの
 * テンプレートの束には「検索」の 1 語と Field の readOnly のぶんしか載らない（minify した束で MailboxPage だけ
 * 33,673 → 33,722 B、OrderReviewPage だけ 17,526 → 17,541 B、Modal だけ 43,514 → 43,533 B。LineChart だけ（17,162 B）は変わらない）。
 * templates.css は 8 KB の予算の中（7,821 → 8,122 B）。残りは約 70 B なので、次にテンプレートを足すときは引き上げる。
 * 同日、JS を 204 → 210 KB、templates.css を 8 → 9 KB に引き上げた。稼働状況と検索結果（P-39・P-40。日ごとの稼働の帯・
 * 障害の経過・登録、当たる所の強調・絞り込みと狭い器の面）を足したため（JS 約 5.5 KB・templates.css 約 0.7 KB）。強調は
 * コマンドパレットと共有にした（internal/match）。名前つき import でだけ使うので、minify した束で Modal だけ・LineChart だけ・
 * MailboxPage だけ・OrderReviewPage だけは ±13 B の中で変わらない（ServiceStatusPage だけは 22,623 B、SearchPage だけは 28,292 B）。
 * 2026-12-19、JS を 210 → 214 KB に引き上げた。土台の部品（U-36〜U-39。ツールバー・面の分割・下の案内・長い一覧）を
 * 足したため（JS 約 4.6 KB・CSS 約 1.0 KB）。名前つき import でだけ使うので、ほかの束に載るのは仕切りの読み上げの文言 2 つ
 * だけ（minify した束で Modal だけ 43,953 → 43,985 B、MailboxPage だけ 33,854 → 33,881 B、LineChart だけ・OrderReviewPage
 * だけ・ServiceStatusPage だけ・SearchPage だけ・ScrollArea だけ・Button だけも +26〜32 B。新しい部品だけの束は Toolbar
 * 8,418 B・SplitPane 8,524 B・BottomNav 8,028 B・VirtualList 10,595 B）。styles.css は 29 KB の予算の中（28,529 → 29,533 B）。
 * 残りは約 160 B なので、次に部品を足すときは引き上げる。
 * 同日、JS を 214 → 219 KB、styles.css を 29 → 30 KB に引き上げた。並べ替えられる一覧とかんばん（U-40・U-41）を足したため
 * （JS 約 5.2 KB・CSS 約 0.6 KB。並べ替えの仕組みは 2 つの部品が共有する）。名前つき import でだけ使うので、ほかの束に
 * 載るのは並べ替えの文言 8 つだけ（minify した束で Modal だけ 43,985 → 44,166 B、MailboxPage だけ 33,881 → 34,047 B、
 * LineChart だけ 16,789 → 16,958 B、Button だけ 10,902 → 11,076 B、ScrollArea だけ 9,378 → 9,546 B、Menu だけ
 * 14,804 → 14,976 B。新しい部品だけの束は SortableList 18,711 B・KanbanBoard 19,046 B で、うち約 15 KB はつまみの Menu）。
 * 同日、JS を 219 → 228 KB、styles.css を 30 → 32 KB に引き上げた。予定表（U-42・U-43。月・週・日・一覧の 4 つの表示と、
 * 予定を引く・伸ばす・キーで動かす仕組み）を足したため（JS 約 9.6 KB・CSS 約 2.1 KB）。時刻の読み書き・週の始まり・
 * 引いている間の送りは、時刻の選択・カレンダー・ガントチャート・並べ替えと共有にした（internal/times・dates・autoscroll）。
 * 名前つき import でだけ使うので、ほかの束に載るのは予定表の文言 12 個だけ（minify した束で Modal だけ 44,166 → 44,435 B、
 * MailboxPage だけ 34,047 → 34,336 B、LineChart だけ 16,958 → 17,241 B、Button だけ 11,076 → 11,360 B、ScrollArea だけ
 * 9,546 → 9,829 B、Menu だけ 14,976 → 15,261 B。Scheduler だけの束は 25,899 B で、頭の帯の Toolbar・Button、「ほか」の
 * Popover、時間の表の ScrollArea を含む）。
 *
 * 同日、JS を 228 → 234 KB に引き上げた。業務アプリの土台のテンプレート 4 つ（P-41〜P-44。記録の一覧・詳細・作成と編集、
 * ダッシュボード）と、その日本語・英語の文言を足したため（JS 約 4.5 KB）。既存の部品の組み合わせなので、ほかの束は
 * 変わらない（minify した束で Modal だけ 44,524 → 44,527 B、Button だけ 11,360 → 11,365 B）。監査ログは絞り込みの行を
 * 記録の一覧と共有にした（AuditLogPage だけの束は 27,816 → 27,919 B）。新しいテンプレートだけの束は ResourceListPage 27,841 B、
 * ResourceDetailPage 25,517 B、ResourceFormPage 25,191 B（設定の節を使うが、SettingsPage 29,357 B は載らない）、
 * DashboardPage 36,119 B（「表示を変える」の並べ替えと、期間の選択のカレンダーを含む）。
 *
 * 同日、JS を 234 → 246 KB、styles.css を 32 → 33 KB、templates.css を 9 → 10 KB に引き上げた。ファイルの一覧とアップロードの
 * 一覧（U-44・U-45）、ファイルの管理と CSV の取り込み（P-45・P-46）、CSV の読み書き（parseCsv・toCsv・decodeCsv・
 * readCsvFile）と、その日本語・英語の文言を足したため（JS 約 11.8 KB・styles.css 約 0.8 KB・templates.css 約 0.2 KB）。
 * 大きさの書き方は FileDrop と、選んだ行の帯は DataTable と共有にした（internal/bytes・bulk-bar）。名前つき import でだけ
 * 使うので、ほかの束に載るのは一覧とアップロードの文言 11 個だけ（minify した束で Modal だけ 44,527 → 44,751 B、Button だけ
 * 11,365 → 11,573 B、AuditLogPage だけ 27,919 → 28,159 B）。新しい部品だけの束は FileBrowser 21,864 B（表の DataTable と
 * 項目の Menu を含む）、UploadList 13,808 B、FileManagerPage 38,111 B（名前を聞く窓と確かめる窓を含む）、ImportPage 27,574 B。
 * CSV の読み書きだけの束は parseCsv 7,426 B・toCsv 7,277 B・readCsvFile 7,683 B で、どの束にも載る土台（約 7.1 KB）を除くと
 * 0.2〜0.6 KB。styles.css の残りは約 730 B なので、次に部品を足すときは引き上げる。
 *
 * 2026-12-20、JS を 246 → 250 KB に引き上げた。入力部品の 2 段目（I-38〜I-41。いくつも選べるセレクト・日時の欄・その場の編集・
 * 支払いのカードの欄と、番号・有効期限の関数）と、その日本語・英語の文言を足したため（JS 約 4 KB・styles.css 約 0.3 KB）。
 * いくつも選べるセレクトは一覧（Listbox）をセレクト・コンボボックスと、日時の欄はカレンダーと時刻の列を I-16・I-20 と共有にした。
 * MultiSelect と DateTimePicker は入力部品なので Modal 名前空間に入る（2026-10-18 の判断）。そのぶん、minify した束で Modal だけが
 * 44,751 → 45,934 B に増える。ほかの束に載るのは文言 12 個だけ（Button だけ 11,573 → 11,749 B）。新しい部品だけの束は
 * ModalMultiSelect 17,989 B（ModalCombobox だけは 17,739 B）、ModalDateTimePicker 18,282 B（ModalDatePicker だけは 15,635 B）、
 * InlineEdit 14,452 B、PaymentCardFields 13,894 B。カードの関数だけの束は cardBrand 7,670 B・formatCardNumber 7,775 B・
 * isCardNumber 7,779 B・formatCardExpiry 7,503 B・isCardExpiry 7,363 B で、どの束にも載る土台（約 7.1 KB）を除くと 0.3〜0.7 KB。
 * styles.css は 33 KB のまま（残りは約 450 B。次に部品を足すときは引き上げる）。
 *
 * 同じ 2026-12-20、JS を 250 → 264 KB、styles.css を 33 → 34 KB に引き上げた。リッチテキストの欄と表示（I-42・I-43）と、
 * 日本語・英語の文言 21 個を足したため（JS 約 14.4 KB・styles.css 約 0.6 KB）。JS の増え方が大きいのは、HTML を読んで決まった要素
 * だけにする関数（DOM を使わず、サーバーでも動く。属性の引用符までブラウザと同じに読む）、欄の DOM を組み直す操作、欄そのもの、
 * 表示が文字に戻す名前つきの実体参照の表（HTML 4 の 253 個）を持つから。Modal 名前空間には入れず、名前つき import でだけ使う。
 * ほかの束に載るのは文言だけ（minify した束で Modal だけ 45,934 → 46,243 B・Button だけ 11,749 → 12,050 B）。
 * 新しい部品だけの束は RichTextEditor 26,845 B・RichTextContent 15,517 B、関数だけの束は sanitizeRichText 10,076 B・
 * parseRichText 10,001 B・linkHref 7,760 B で、どの束にも載る土台（約 7.4 KB）を除くと 0.3〜2.6 KB。
 * 残りは JS が約 1.5 KB（CJS）、styles.css が約 900 B。次に部品を足すときは引き上げる。
 *
 * 同じ 2026-12-20、JS を 264 → 268 KB に引き上げた。動画と音声のプレーヤー（U-46・U-47）、メニューのひとつを選ぶ項目（U-21）、
 * 日本語・英語の文言 13 個を足したため（JS 約 4.3 KB・styles.css 約 0.6 KB）。Modal 名前空間には入れず、名前つき import でだけ使う。
 * ほかの束に載るのは文言だけ（minify した束で Modal だけ 46,243 → 46,424 B・Button だけ 12,050 → 12,247 B）。
 * 新しい部品だけの束は VideoPlayer 21,181 B・AudioPlayer 20,495 B（スライダー・メニュー・ボタンを含む。Menu だけの束は 17,429 B）。
 * styles.css は 34 KB のまま（残りは約 300 B）。JS の残りは約 1.3 KB（CJS）。次に部品を足すときは引き上げる。
 *
 * 同じ 2026-12-20、JS を 268 → 272 KB、styles.css を 34 → 35 KB に引き上げた。画像の拡大・ビューア・前後の比較（U-48〜U-50）と、
 * 日本語・英語の文言 9 個を足したため（JS 約 3.5 KB・styles.css 約 0.8 KB）。横の列の位置の読み取り（カルーセル・ギャラリーと共有）の
 * 直しも、ここに入る。Modal 名前空間には入れず、名前つき import でだけ使う。ほかの束に載るのは、文言と、ギャラリーが使う列の直し
 * （minify した束で Modal だけ 46,424 → 46,758 B・Button だけ 12,247 → 12,370 B）。
 * 新しい部品だけの束は ImageZoom 13,914 B・ImageViewer 24,799 B・ImageCompare 9,368 B（ImageZoom はスクロールする領域とボタンを、
 * ImageViewer はモーダルと ImageZoom を含む。ScrollArea だけの束は 10,833 B）。
 * 残りは JS が約 1.8 KB（CJS）、styles.css が約 500 B。次に部品を足すときは引き上げる。
 *
 * 同じ 2026-12-20、JS を 272 → 277 KB、styles.css を 35 → 36 KB に引き上げた。商品を見せる部品とページ（U-51〜U-53・I-44・
 * P-47・P-48）と、日本語・英語の文言（部品 3 個・テンプレート 2 組）を足したため（JS 約 5.0 KB・styles.css 約 0.8 KB・
 * templates.css 約 0.5 KB）。絞り込みの束（検索結果のページと共有）を別のファイルへ出したのも、ここに入る。
 * Modal 名前空間には入れず、名前つき import でだけ使う。ほかの束に載るのは部品の文言だけ
 * （minify した束で Modal だけ 46,758 → 46,831 B・Button だけ 12,370 → 12,444 B）。
 * 新しい部品だけの束は Price 12,250 B・RatingStars 10,385 B・ProductCard 12,360 B・ProductGrid 8,949 B・RadioCards 14,049 B、
 * ページだけの束は ProductListPage 28,405 B・ProductDetailPage 32,647 B（一覧は絞り込み・シート・ページ送りを、詳細は
 * ビューア・数の欄・選択肢のカードを含む。SearchPage だけの束は 29,910 B）。
 * 残りは JS が約 1.8 KB（CJS）、styles.css が約 800 B、templates.css が約 410 B。次に部品を足すときは引き上げる。
 *
 * 同じ 2026-12-20、JS を 277 → 282 KB に引き上げた。買うためのページ（P-49〜P-51: カート・注文の手続き・注文の詳細）と、
 * 日本語・英語の文言（テンプレート 3 組）を足したため（JS 約 5.5 KB・templates.css 約 0.3 KB。styles.css は変わらない）。
 * 商品の表・金額の一覧・お届け先の書き方は、注文の最終確認（P-32）と共有する形で別のファイルへ出した。
 * 部品は足していないので、ほかの束は変わらない（minify した束で Modal だけ 46,831 B・Button だけ 12,444 B のまま）。
 * ページだけの束は CartPage 20,334 B・CheckoutPage 25,671 B・OrderDetailPage 16,635 B（カートは数の欄を、注文の手続きは
 * 姓名と住所の束・選択肢のカード・直す所のまとめを、注文の詳細は手順を含む。OrderReviewPage だけの束は 18,978 B）。
 * 残りは JS が約 1.2 KB（CJS）、styles.css が約 780 B、templates.css が約 100 B。次にテンプレートを足すときは引き上げる。
 *
 * 2026-12-23、JS を 282 → 287 KB、templates.css を 10 → 11 KB に引き上げた。予約（I-45 TimeSlots・P-52 BookingPage・
 * P-53 BookingDetailPage と toICalendar）と、日本語・英語の文言（テンプレート 2 組）を足したため
 * （JS 約 4.4 KB・styles.css 約 0.1 KB・templates.css 約 0.1 KB）。TimeSlots は RadioCards（I-44）の薄い包みで、
 * Modal 名前空間には入れない。名前つき import でだけ使うので、ほかの束は変わらない。
 * 束を測るスクリプトを作り直したので、数字はこの日に測り直したもの（esbuild で minify して gzip。前のコミットも同じ手順で
 * 測って比べた）: Modal だけ 46,571 B・Button だけ 13,117 B・RadioCards だけ 14,682 B は前と同じ。OrderReviewPage だけ
 * 19,570 → 19,591 B・CheckoutPage だけ 26,270 → 26,287 B（直す所のまとめの行き先に、Tab で止まる所を足したぶん）。
 * 新しい束は TimeSlots 15,056 B・toICalendar 9,440 B・BookingPage 27,595 B・BookingDetailPage 17,343 B
 * （申し込みは、カレンダー・枠・姓名の束・選択肢のカード・直す所のまとめを含む）。
 * 残りは JS が約 1.8 KB（CJS）、styles.css が約 690 B、templates.css が約 1.0 KB。次に部品を足すときは styles.css を引き上げる。
 *
 * 同日、JS を 287 → 293 KB、styles.css を 36 → 37 KB、templates.css を 11 → 12 KB に引き上げた。読むための部品とページ
 * （U-54 TableOfContents・U-55 ArticleCard / ArticleGrid・I-43 の richTextOutline と見出しの id・P-54 ArticleListPage・
 * P-55 ArticlePage・P-56 DocsPage）と、日本語・英語の文言（部品 2 語、テンプレート 3 組）を足したため
 * （JS 約 5.4 KB・styles.css 約 0.4 KB・templates.css 約 1.4 KB。templates.css は、本文の器 .g-prose と、
 * 記事・ドキュメントの列の形）。どれも名前つき import でだけ使うので、ほかの束は、既定の文言に足した 2 語のぶんだけ増える:
 * Modal だけ 46,571 → 46,600 B・Button だけ 13,117 → 13,151 B。新しい束は TableOfContents 13,831 B・ArticleCard 13,444 B・
 * ArticleListPage 18,234 B・ArticlePage 19,205 B・DocsPage 27,834 B（ドキュメントは、横から出る面・パンくず・
 * 自前のスクロールバーを含む）。RichTextContent だけは 16,627 B。
 * 残りは JS が約 2.5 KB（CJS）、styles.css が約 1.3 KB、templates.css が約 660 B。次にページを足すときは templates.css を引き上げる。
 *
 * 同日、JS を 293 → 299 KB に引き上げた。コミュニティの部品とページ（U-56 ReactionButton・U-57 Post・U-58 CommentThread・
 * P-57 FeedPage・P-58 PostDetailPage・P-59 ProfilePage）と、日本語・英語の文言（部品 11 語、テンプレート 4 組）を足したため
 * （JS 約 6.3 KB・styles.css 約 0.7 KB・templates.css 約 0.5 KB）。CSS は、どちらも予算の中に収まったので据え置いた。
 * どれも名前つき import でだけ使うので、ほかの束は、既定の文言に足した 11 語のぶんだけ増える:
 * Modal だけ 46,600 → 46,786 B・Button だけ 13,151 → 13,330 B。新しい束は ReactionButton 10,571 B・Post 20,301 B・
 * CommentThread 21,781 B・FeedPage 25,150 B・PostDetailPage 25,198 B・ProfilePage 24,647 B（投稿は、メニューとアバターを含む）。
 * 相対の時刻（「5 分前」）は NotificationCenter と共有にした（NotificationCenter だけは 18,164 B）。
 * 残りは JS が約 2.4 KB（CJS）、styles.css が約 600 B、templates.css が約 190 B。次に部品やページを足すときは、CSS を両方とも引き上げる。
 *
 * 同日、JS を 299 → 302 KB、templates.css を 12 → 13 KB に引き上げた。ランディングの節（P-60 HeroSection・P-61 FeatureSection・
 * P-62 TestimonialSection・P-63 CtaSection）と順番待ち（P-64 WaitlistForm・WaitlistPage）、日本語・英語の文言（テンプレート 2 組）を
 * 足したため（JS 約 1.9 KB・templates.css 約 0.9 KB）。styles.css は触っていない。
 * どれも名前つき import でだけ使う。ほかの束は、予約の data-* に足した 1 語のぶんだけ増える:
 * Modal だけ 46,786 → 46,788 B・Button だけ 13,330 → 13,335 B。新しい束は HeroSection 13,462 B・FeatureSection 13,353 B・
 * TestimonialSection 14,010 B・CtaSection 13,460 B・WaitlistForm 20,378 B・WaitlistPage 21,392 B
 * （節は、文節の折り返しとリンクのほかに何も連れてこない。順番待ちは、メールアドレスのフォームを含む）。
 * 残りは JS が約 3.5 KB（CJS）、styles.css が約 600 B、templates.css が約 300 B。次にページを足すときは templates.css を引き上げる。
 *
 * 同日、JS を 302 → 307 KB、templates.css を 13 → 14 KB に引き上げた。「役に立ちましたか」の問い（U-59 ArticleFeedback）、
 * 勧める可能性のアンケート（I-46 NpsSurvey）、ヘルプセンター（P-65 HelpCenterPage）、問い合わせの一覧と詳細（P-66 TicketListPage・
 * P-67 TicketDetailPage）、日本語・英語の文言（部品 13 語・テンプレート 3 組）を足したため（数字は VERIFICATION.md の同じ日の行）。
 * styles.css は 37 KB のまま収まった。
 * ページはどれも名前つき import でだけ使う。ほかの束は、既定の文言に足した 13 語のぶんだけ増える（Modal だけ・Button だけの束で約 330 B）。
 *
 * 2026-12-24、JS を 307 → 313 KB、styles.css を 37 → 38 KB に引き上げた。画像の切り抜き・回転・反転（U-60 ImageCropper）、
 * その書き出し（renderImage・cropPixels・FULL_CROP）、日本語・英語の文言（部品 15 語）を足したため
 * （数字は VERIFICATION.md の同じ日の行）。templates.css は変わらない。
 * ImageCropper は名前つき import でだけ使う。ほかの束は、既定の文言に足した 15 語のぶんだけ増える:
 * Modal だけ 47,120 → 47,467 B・Button だけ 13,668 → 14,017 B。新しい束は ImageCropper 23,276 B・renderImage 10,629 B・
 * cropPixels 9,946 B（定数の FULL_CROP だけの束が 9,847 B なので、renderImage のぶんは約 0.8 KB）。
 * 残りは JS が約 4.8 KB（CJS）、styles.css が約 600 B、templates.css が約 800 B。次に部品を足すときは styles.css を引き上げる。
 *
 * 同日、JS を 313 → 318 KB、styles.css を 38 → 39 KB に引き上げた。色の調整とフィルター（U-61 ImageAdjustPanel・
 * U-62 ImageFilterPicker・U-63 ImagePreview・U-64 ImageHistogram）、分布を数える readImageHistogram、色の行列
 * （imageColorMatrix・IMAGE_FILTERS・NO_ADJUSTMENTS）、スライダーの塗りの起点（origin）、日本語・英語の文言（部品 15 語）を
 * 足したため（数字は VERIFICATION.md の同じ日の行）。templates.css は変わらない。
 * どれも名前つき import でだけ使う。ほかの束は、既定の文言に足した語と、スライダーの origin のぶんだけ増える:
 * Modal だけ 47,467 → 47,781 B・Button だけ 14,017 → 14,245 B。新しい束は ImageAdjustPanel 15,308 B・
 * ImageFilterPicker 16,310 B・ImagePreview 12,222 B・ImageHistogram 11,485 B・readImageHistogram 11,677 B。
 * 残りは JS が約 5.7 KB（CJS）、styles.css が約 1.2 KB、templates.css が約 800 B。
 *
 * 同日、レイヤーの一覧とマスクのブラシ（U-65 LayerPanel・U-66 MaskPainter・renderMask・flattenLayers、文言 14 語）を
 * 足した。予算は引き上げていない（数字は VERIFICATION.md の同じ日の行）。
 * 残りは JS が約 1.4 KB（CJS）、styles.css が約 700 B、templates.css が約 800 B。次に部品を足すときは、
 * JS と styles.css を引き上げる。
 *
 * 2026-12-25、JS を 318 → 323 KB に引き上げた。写真の編集のページ（P-68 PhotoEditorPage）、元に戻す履歴の共通のフック
 * （MaskPainter と共有）、日本語・英語の文言（テンプレート 1 組 12 語）を足したため（数字は VERIFICATION.md の同じ日の行）。
 * styles.css は変わらない。templates.css は 14 KB のまま収まった。
 * ページは名前つき import でだけ使う。ほかの束は、予約の data-* に足した 1 語のぶんだけ増える:
 * Modal だけ 48,098 → 48,102 B・Button だけ 14,562 → 14,565 B。新しい束は PhotoEditorPage 30,846 B。
 * ImageCropper だけは 24,578 → 24,632 B（知らせの 2 つ目の引数）、MaskPainter だけは 21,699 → 21,815 B（履歴をフックに出した）。
 * 残りは JS が約 4.4 KB（CJS）、styles.css が約 700 B、templates.css が約 650 B。次に部品を足すときは styles.css を、
 * ページを足すときは templates.css を引き上げる。
 *
 * 同日、生成 AI の制作画面（U-67 GenerationQueue・U-68 ThumbnailGrid・P-69 GenerationStudioPage、文言は部品 5 語と
 * テンプレート 1 組 15 語）を足した。予算は引き上げていない（数字は VERIFICATION.md の同じ日の行）。
 * 待ち行列の行は、アップロードの一覧と同じ実装（internal/job-list）を共有する。
 * 残りは JS が約 1.6 KB（CJS）、styles.css が約 600 B、templates.css が約 540 B。次に足すときは、3 つとも引き上げる。
 *
 * 同日、描き直しのページ（P-70 InpaintPage、文言はテンプレート 1 組 12 語）を足した。新しい部品は無い（塗る面と比較は、
 * 今ある部品を使う）ので、予算の中に収まった。引き上げていない（数字は VERIFICATION.md の同じ日の行）。
 * 残りは JS が約 770 B（CJS）、styles.css が約 600 B、templates.css が約 400 B。次に足すときは、足すものに合わせて引き上げる。
 *
 * 同日、JS を 323 → 331 KB、styles.css を 39 → 40 KB に引き上げた。波形と範囲の選択（U-69 Waveform・readAudioPeaks）、
 * 範囲の 2 本の摘みの共通の実装（RangeSlider と共有）、小数つきの時間の表記、日本語・英語の文言（部品 2 語）を足したため
 * （数字は VERIFICATION.md の同じ日の行）。templates.css は変わらない。
 * どちらも名前つき import でだけ使う。ほかの束は、既定の文言に足した 2 語のぶんだけ増える:
 * Modal だけ 48,202 → 48,326 B・Button だけ 14,667 → 14,694 B。新しい束は Waveform 12,686 B・readAudioPeaks 10,799 B。
 * RangeSlider だけは 11,942 → 12,047 B（摘みを共通の実装に出した）、AudioPlayer だけは 22,529 → 22,614 B（時間の表記を共有）。
 * 引き上げは、続けて足す動画・音楽の部品（タイムライン・ミキサー・字幕とマーカー）のぶんを見込んでいる。
 * 残りは JS が約 7.0 KB（CJS）、styles.css が約 1.2 KB、templates.css が約 400 B。
 *
 * 同日、複数トラックのタイムライン（U-70 MediaTimeline）を足した。予算は変えていない（数字は VERIFICATION.md の同じ日の行）。
 * 名前つき import でだけ使う。ほかの束は、既定の文言に足した 4 語のぶんだけ増える:
 * Modal だけ 48,326 → 48,421 B・Button だけ 14,694 → 14,785 B。新しい束は MediaTimeline 23,851 B。
 * 残りは JS が約 2.2 KB（CJS）、styles.css が約 260 B。次の部品（ミキサー・字幕とマーカー）で引き上げが要る。
 *
 * 同日、JS を 331 → 339 KB、styles.css を 40 → 42 KB に引き上げた。ミキサー（U-71 Mixer・mixerGain）、レベルメーター（U-72 LevelMeter）、
 * スライダーの縦の向き（I-10）を足した（数字は VERIFICATION.md の同じ日の行）。styles.css は、引き上げる前の予算を約 190 B 越えた。
 * どれも名前つき import でだけ使う。ほかの束は、既定の文言に足した 5 語のぶんだけ増える:
 * Modal だけ 48,421 → 48,556 B・Button だけ 14,785 → 14,880 B。新しい束は Mixer 18,417 B・LevelMeter 11,896 B。
 * 引き上げは、続けて足す字幕とマーカーのぶんを見込んでいる。残りは JS が約 8.8 KB（CJS）、styles.css が約 1.8 KB。
 *
 * 2026-12-26、字幕の編集（U-73 CaptionEditor・parseCaptions・formatCaptions）を足した。予算は変えていない
 * （数字は VERIFICATION.md の同じ日の行）。名前つき import でだけ使う。ほかの束は、既定の文言に足した 12 語のぶんだけ増える。
 * 束を測る台本を作り直したので、前のコミットも同じ手順で測って比べた: Modal だけ 48,626 → 48,769 B・Button だけ 14,380 → 14,526 B。
 * 新しい束は CaptionEditor 18,451 B、関数だけの束は parseCaptions 10,200 B・formatCaptions 10,161 B。
 * 残りは JS が約 6.4 KB（CJS）、styles.css が約 1.6 KB。
 *
 * 同日、タイムラインのマーカー（U-74。MediaTimeline の markers）を足した。予算は変えていない（数字は VERIFICATION.md の同じ日の行）。
 * 新しい部品は無い（公開 API は 379 個のまま）。ほかの束は、既定の文言に足した 5 語のぶんだけ増える:
 * Modal だけ 48,769 → 48,837 B・Button だけ 14,526 → 14,597 B。MediaTimeline だけの束は 23,787 → 24,675 B。
 * 残りは JS が約 5.1 KB（CJS）、styles.css が約 1.4 KB。
 *
 * 同日、ツアー（U-75 Tour）を足した。予算は変えていない（数字は VERIFICATION.md の同じ日の行）。名前つき import でだけ使う。
 * ほかの束は、既定の文言に足した 1 語のぶんだけ増える: Modal だけ 48,837 → 48,852 B・Button だけ 14,597 → 14,603 B。
 * 新しい束は Tour 26,906 B（モーダルの土台を含む）。
 * 残りは JS が約 3.4 KB（CJS）、styles.css が約 1.0 KB。次に部品を足すときは、どちらも上げる。
 *
 * 同日、タイムラインのクリップの削除とトラックの組（U-76。MediaTimeline の onClipRemove と MediaTrack の group）を足した。
 * 予算は変えていない。新しい部品は無い（公開 API は 380 個のまま）。ほかの束は、既定の文言に足した 3 語のぶんだけ増える:
 * Modal だけ 48,852 → 48,902 B・Button だけ 14,603 → 14,655 B。MediaTimeline だけの束は 24,675 → 25,174 B。
 * 残りは JS が約 2.6 KB（CJS）、styles.css が約 1.0 KB。
 *
 * 同日、動画の編集のページ（P-71 VideoEditorPage、文言はテンプレート 1 組 24 語）と、クリップの trimLimit（U-70）を足した。
 * JS を 339 → 347 KiB、templates.css を 14 → 15 KiB に上げた（数字は VERIFICATION.md の同じ日の行）。新しい部品は無い
 * （試写・タイムライン・字幕の編集・タブ・スクロールする領域は、既にある部品を組んでいる）。名前つき import でだけ使う:
 * Modal だけ 48,902 B・Button だけ 14,655 B は変わらない（テンプレートの文言は、使うページの束にだけ載る）。
 * MediaTimeline だけの束は 25,174 → 25,274 B（trimLimit）。新しい束は VideoEditorPage 38,834 B。
 * 引き上げは、続けて足す音の編集のページのぶんを見込んでいる。残りは JS が約 6.9 KB（CJS）、templates.css が約 1.3 KB、
 * styles.css は変わらず約 1.0 KB。
 * 同日、タイムラインのクリップの波形（U-77 MediaClip の peaks、VideoEditorMedia の peaks）を足した。予算は変えていない。
 * 新しい公開の名前は無い。棒を描く式は、波形（Waveform）と共有する（internal/peaks）。名前つき import でだけ使う:
 * Modal だけ 48,902 B・Button だけ 14,655 B は変わらない（切り出した山を覚える WeakMap は PURE を付け、使わない束に残さない）。
 * MediaTimeline だけの束は 25,274 → 25,529 B、VideoEditorPage は 38,834 → 39,233 B、Waveform は 12,262 B。
 * 残りは JS が約 6.5 KB（CJS）、templates.css が約 1.3 KB、styles.css が約 0.9 KB。
 * 同日、音の編集のページ（P-72 AudioEditorPage、文言はテンプレート 1 組 23 語）を足した。予算は変えていない。
 * 新しい部品は無い（タイムライン・ミキサーは、既にある部品を組んでいる）。クリップ・マーカー・履歴の仕組みは、
 * 動画の編集のページと共有する（templates/timeline-project）。名前つき import でだけ使う:
 * Modal だけ 48,902 B・Button だけ 14,655 B・MediaTimeline だけ 25,529 B・Mixer だけ 18,270 B は変わらない。
 * VideoEditorPage だけの束は 39,233 → 39,581 B、新しい束は AudioEditorPage 33,802 B。
 * 残りは JS が約 5.3 KB（CJS）、templates.css が約 1.2 KB、styles.css が約 0.9 KB。
 * 同日、QR コード（U-78 QrCode・qrMatrix）を足した。予算は変えていない。符号器は自作（依存なし）。
 * 誤り訂正の表は、数字だけの配列にしてある（呼び出しを含まないので、使わない束に残らない）。名前つき import でだけ使う:
 * Modal だけ 48,902 B・Button だけ 14,655 B は変わらない。新しい束は QrCode 13,542 B。
 * 残りは JS が約 1.4 KB（CJS）、templates.css が約 1.2 KB、styles.css が約 0.8 KB。次に足すときは、予算を上げる。
 * 同日、2 段階認証の登録のページ（P-73 TwoFactorSetupPage、文言はテンプレート 1 組 18 語）を足した。CJS が 42 B 超えたので、
 * JS を 347 → 355 KiB に上げた（前の引き上げと同じ 8 KiB。数字は VERIFICATION.md の同じ日の行）。新しい部品は無い
 * （QR コード・確認コードのフォーム・コピーのボタンは、既にある物を組んでいる）。名前つき import でだけ使う:
 * Modal だけ 48,902 B・Button だけ 14,655 B・QrCode だけ 13,542 B は変わらない。QR コードの符号器と新しい文言は、
 * ほかの認証のページの束（SignInPage・TwoFactorPage・SignOutPage）に載らない（束の中身を見て確かめた）。
 * 新しい束は TwoFactorSetupPage 24,589 B（TwoFactorPage は 21,016 B）。
 * 残りは JS が約 8.0 KB（CJS）、templates.css が約 1.0 KB、styles.css が約 0.8 KB。
 * 同日、差分の表示（U-79 DiffView・diffLines、文言は部品 11 語）を足した。予算は変えていない。差分の計算は自作（依存なし）。
 * 部品の文言を足したので、名前つき import でだけ使う束も少し増える: Modal だけ 48,902 → 49,041 B・Button だけ 14,655 → 14,795 B。
 * 新しい束は DiffView 16,965 B。
 * 残りは JS が約 5.3 KB（CJS）、templates.css が約 1.0 KB、styles.css が約 0.4 KB。次に CSS を足すときは、予算を上げる。
 *
 * 同日、署名の欄（U-80 SignaturePad・signatureSvg、文言は部品 5 語）を足した。予算は変えていない（CSS は 198 B の増加で、収まった）。
 * 線は SVG で描くので、canvas も画像の処理も持たない。Modal だけ 49,041 → 49,132 B・Button だけ 14,795 → 14,884 B。
 * 新しい束は SignaturePad 16,950 B、関数だけの束は signatureSvg 10,713 B。
 * 同日、バーコード（U-81 Barcode・barcodeBars、文言は足していない）を足した。予算は変えていない（残りは CJS で約 0.8 KB、CSS で約 0.2 KB）。
 * 新しい束は Barcode 13,041 B、関数だけの束は barcodeBars 11,364 B。次に部品を足すときは、JS と CSS の予算を上げる。
 * 同日、残り時間（U-82 Countdown、文言は部品 2 語）を足した。CJS が予算を 541 B 超えたので、JS を 355 → 363 KiB に上げた
 * （前の引き上げと同じ 8 KiB。数字は VERIFICATION.md の同じ日の行）。styles.css は 78 B の増加で収まった（残りは約 0.1 KB。次に CSS を足すときは上げる）。
 * 新しい束は Countdown 12,397 B。Modal だけ 49,132 → 49,171 B・Button だけ 14,884 → 14,923 B（文言 2 語のぶん）。
 * 同日、座席の表（U-83 SeatMap、文言は部品 5 語）を足した。styles.css が予算を 420 B 超えたので、42 → 44 KiB に上げた
 * （前の引き上げと同じ 2 KiB。残りは約 1.6 KB）。JS は変えていない（残りは CJS で約 5.3 KB）。
 * 新しい束は SeatMap 13,094 B。Modal だけ 49,171 → 49,267 B・Button だけ 14,923 → 15,020 B（文言 5 語のぶん）。
 * 同日、投票（U-84 Poll、文言は部品 5 語）を足した。予算は変えていない（残りは CJS で約 4.1 KB・CSS で約 1.3 KB）。
 * 新しい束は Poll 18,819 B（選択肢の束とフォームの部品を含む）。Modal だけ 49,267 → 49,349 B・Button だけ 15,020 → 15,103 B。
 * 同日、振り分けの一覧（U-85 TransferList、文言は部品 9 語）を足した。予算は変えていない（残りは CJS で約 2.3 KB・CSS で約 1.0 KB。
 * 次に部品を足すときは、どちらかを上げることになる）。新しい束は TransferList 18,757 B。Modal だけ 49,349 → 49,453 B・Button だけ 15,103 → 15,209 B。
 * 同日、階層のセレクト（I-47 Cascader、文言は足していない）を足した。CJS が予算を 182 B 超えたので、JS を 363 → 371 KiB に上げた
 * （前の引き上げと同じ 8 KiB。数字は VERIFICATION.md の同じ日の行）。styles.css は 239 B の増加で収まった（残りは約 0.7 KB。次に CSS を足すときは上げる）。
 * 新しい束は Cascader 21,261 B（一覧の窓 Popup・文字送り・選択肢の束を含む）。Modal だけ 49,453 B・Button だけ 15,209 B のまま（文言を足していないので）。
 * 同日、見直しの 2 巡目の修正（23 項目。部品も文言も足していない）で ESM が約 2.7 KB 増えた。Modal だけ 49,453 → 49,578 B。
 * 同日、請求書のページ（P-74 InvoicePage、文言はテンプレート 1 組 18 語）を足した。予算は変えていない（残りは CJS で約 4.0 KB・
 * templates.css で約 1.0 KB・styles.css で約 0.7 KB）。節・表・金額の形は注文のページのものを使う。新しい束は InvoicePage 19,199 B。
 * 同日、見直しの 3 巡目の修正（48 件。部品も文言も足していない）で ESM が約 3.3 KB 増えた。予算は変えていない
 * （残りは CJS で約 0.6 KB。次に JS を足すときは上げる）。Modal だけ 49,578 B・Button だけ 15,207 B。
 * 同日、見直しの 4 巡目の修正（52 件。部品も文言も足していない）で ESM が約 2.3 KB 増え、CJS が予算を 1,693 B 超えた。
 * JS を 371 → 379 KiB に上げた（前の引き上げと同じ 8 KiB）。Modal だけ 49,578 → 50,268 B（値を持つ部品が form の reset を聞く仕組みのぶん）。
 * 同日、form の reset を残りの部品に広げ、消えた項目のフォーカスを直した。ESM は 108 B 増（378,463 B）。予算は変えていない
 * （残りは CJS で約 6.4 KB）。Modal だけ 50,353 B・Button だけ 15,207 B。
 */
const BUDGETS = {
  'dist/index.js': 379 * 1024,
  'dist/index.cjs': 379 * 1024,
  'dist/styles.css': 44 * 1024,
  'dist/templates.css': 15 * 1024,
};

const REQUIRED_EXPORTS = [
  'ModalRoot',
  'ModalHeader',
  'ModalControls',
  'ModalBack',
  'ModalClose',
  'ModalIndicator',
  'ModalTitle',
  'ModalDescription',
  'ModalBody',
  'ModalSection',
  'ModalFooter',
  'ModalButton',
  'ModalGate',
  'ModalConsent',
  'ModalGateStatus',
  'ModalMedia',
  'ModalGallery',
  'ModalField',
  'ModalFieldset',
  // 入力部品。I-01〜I-15。
  'ModalInput',
  'ModalPasswordInput',
  'ModalSearchInput',
  'ModalTextarea',
  'ModalNumberField',
  'ModalCodeInput',
  'ModalCheckbox',
  'ModalCheckboxGroup',
  'ModalRadioGroup',
  'ModalSegmented',
  'ModalRating',
  'ModalSlider',
  'ModalRangeSlider',
  'ModalSelect',
  'ModalCombobox',
  'ModalDatePicker',
  'ModalFileDrop',
  'ModalChips',
  'ModalSwitch',
  'ModalTable',
  'ModalChart',
  'ModalHandle',
  'resolveDetents',
  'snapToDetent',
  'ModalAlert',
  'ModalHost',
  'useModals',
  'confirm',
  'Modal',
  'GassanProvider',
  // fail-closed の契約そのもの。dist から消えたら G-12 が黙って壊れる。
  'selectBlockers',
  'DEFAULT_UNRESOLVED_GATE_MESSAGE',
  // 日本語の文節折り返しを gassan の外の UI にも効かせる入口。W-05。
  'Phrase',
  'splitPhrases',
  // 動きの段の名前（none / subtle / standard / expressive）。選ぶ UI を作る側が並べるのに使う。V-01。
  'MOTION_PRESETS',
  // カレンダー。期間・ページの上のカレンダー・日本の祝日。I-16〜I-19。
  'ModalCalendar',
  'ModalRangeCalendar',
  'ModalDateRangePicker',
  'commonDateRanges',
  'DATE_RANGE_PRESETS',
  'japaneseHoliday',
  'japaneseHolidays',
  'japaneseHolidayNames',
  'japaneseHolidayResolver',
  // 時刻の選択。I-20。
  'ModalTimePicker',
  // 色の選択。I-23。
  'ModalColorPicker',
  // タグの入力・パスワードの強さ。I-21 / I-22。
  'ModalTagInput',
  'ModalPasswordStrength',
  // トースト。N-01〜N-08。
  'toast',
  'ToastHost',
  'resetToasts',
  // ページの上の部品。U-01〜U-16。
  'Button',
  'ButtonLink',
  'IconButton',
  'CopyButton',
  'Badge',
  'Avatar',
  'AvatarGroup',
  'Kbd',
  'Divider',
  'Card',
  'Stat',
  'EmptyState',
  'DescriptionList',
  'Timeline',
  'Progress',
  'Spinner',
  'Skeleton',
  'Banner',
  // ページの上の部品の 2 段目。U-17〜U-24。
  'Tabs',
  'Accordion',
  'Tooltip',
  'Popover',
  'Menu',
  'ContextMenu',
  'Breadcrumbs',
  'Pagination',
  'Steps',
  // ページの見出しの帯とデータの表。U-25 / U-26。
  'PageHeader',
  'DataTable',
  'CommandPalette',
  // グラフ。Q-01〜Q-12。
  'LineChart',
  'BarChart',
  'DonutChart',
  'Sparkline',
  'BarList',
  'Gauge',
  // 分析のグラフと図。Q-13〜Q-20。
  'ScatterChart',
  'RadarChart',
  'Heatmap',
  'WaterfallChart',
  'ParetoChart',
  'FunnelChart',
  'FishboneDiagram',
  'GanttChart',
  // カルーセル。U-28 / U-29。
  'Carousel',
  // 会話。E-01〜E-08。
  'ChatThread',
  'ChatComposer',
  'TypingIndicator',
  'ChatSuggestions',
  // コードの塊・ツリー・通知の一覧・はじめのチェックリスト。U-30〜U-33。
  'CodeBlock',
  'TreeView',
  'NotificationCenter',
  'Checklist',
  // スクロールバー。U-35。
  'ScrollArea',
  'PageScrollbar',
  'SCROLLBAR_VISIBILITIES',
  // チャットのウィジェット。E-09。
  'ChatWidget',
  // 日本の入力。I-25〜I-31。束（住所・姓名・生年月日・口座）は Modal 名前空間に入れないので、中立の名前だけ。
  'ModalNativeSelect',
  'ModalEmailInput',
  'NameFields',
  'AddressFields',
  'BirthDateInput',
  'BankAccountFields',
  'toHalfWidth',
  'toFullWidth',
  'normalizeText',
  'normalizeAddress',
  'toKatakana',
  'toHiragana',
  'isKana',
  'toZenginKana',
  'digitsOf',
  'formatPostalCode',
  'isPostalCode',
  'normalizePhone',
  'isPhoneNumber',
  'isMobilePhone',
  'isCorporateNumber',
  'normalizeInvoiceNumber',
  'isInvoiceNumber',
  'isMyNumber',
  'YUCHO_BANK_CODE',
  'yuchoToBranch',
  'COMMON_EMAIL_DOMAINS',
  'CARRIER_EMAIL_DOMAINS',
  'normalizeEmail',
  'suggestEmail',
  'isCarrierEmail',
  'ageOn',
  'japaneseEra',
  'PREFECTURES',
  // フォーム部品の中立の名前（ModalInput などと同じもの）。
  'Field',
  'Fieldset',
  'Input',
  'PasswordInput',
  'SearchInput',
  'Textarea',
  'NumberField',
  'CodeInput',
  'Checkbox',
  'CheckboxGroup',
  'RadioGroup',
  'Segmented',
  'Rating',
  'Slider',
  'RangeSlider',
  'Select',
  'Combobox',
  'DatePicker',
  'DateRangePicker',
  'Calendar',
  'RangeCalendar',
  'TimePicker',
  'ColorPicker',
  'TagInput',
  'PasswordStrength',
  'NativeSelect',
  'EmailInput',
  'FileDrop',
  'Chips',
  'Switch',
  'Table',
  'Alert',
  'Chart',
  // ページのテンプレート。P-01〜P-11。
  'SiteProvider',
  'SiteLink',
  'useSite',
  'AuthLayout',
  'StatusLayout',
  'SignInPage',
  'SignUpPage',
  'ForgotPasswordPage',
  'ResetPasswordPage',
  'TwoFactorPage',
  'VerifyEmailPage',
  'SignOutPage',
  'ErrorPage',
  'MaintenancePage',
  'SiteLayout',
  'DocumentPage',
  'FaqPage',
  'PricingPage',
  'ContactPage',
  'ChangelogPage',
  'japaneseTemplateLabels',
  'englishTemplateLabels',
  'ERROR_STATUSES',
  // アプリの枠。P-12。
  'AppShell',
  // アプリの中のページ。P-13〜P-17。
  'SettingsPage',
  'SettingsSection',
  'MembersPage',
  'BillingPage',
  'OnboardingPage',
  'InviteAcceptPage',
  // 会話のページ。P-18 / P-19。
  'ChatPage',
  'AssistantPage',
  // メール。P-20。
  'MailboxPage',
  // ログインと登録の形を変えたもの。P-21〜P-30。
  'AuthDialog',
  'EmailFirstPage',
  'MagicLinkPage',
  'PhoneSignInPage',
  'QuickSignUpPage',
  'RegistrationWizardPage',
  'GuestAccountCard',
  'PasskeyPromptPage',
  'AccountChooserPage',
  'ReauthDialog',
  // 登録の欄（I-33〜I-37）と業種ごとの登録（P-31）。
  'OccupationField',
  'PurposeField',
  'PepsField',
  'UsPersonField',
  'TaxResidencyField',
  'DeclarationField',
  'MyNumberField',
  'CompanyFields',
  'IdentityMethodField',
  'identityMethods',
  'GuardianFields',
  'MarketingConsentField',
  'RegistrationPresetPage',
  'emptyRegistrationValues',
  'REGISTRATION_PRESETS',
  'REGISTRATION_PRESET_IDS',
  'OCCUPATIONS',
  'PURPOSES',
  'japaneseRegistrationLabels',
  'englishRegistrationLabels',
  'useRegistrationLabels',
  // 購入と同意（P-32〜P-35）。
  'OrderReviewPage',
  'CancelSubscriptionPage',
  'CookieConsent',
  'ExternalTransmissionList',
  'CONSENT_CATEGORIES',
  'ApiKeysPage',
  'AuditLogPage',
  'NotificationSettingsPage',
  'ServiceStatusPage',
  'SearchPage',
  'Toolbar',
  'ToolbarGroup',
  'SplitPane',
  'BottomNav',
  'VirtualList',
  'SortableList',
  'KanbanBoard',
  'Scheduler',
  'ResourceListPage',
  'ResourceDetailPage',
  'ResourceFormPage',
  'DashboardPage',
  'FileBrowser',
  'UploadList',
  'parseCsv',
  'toCsv',
  'decodeCsv',
  'readCsvFile',
  'FileManagerPage',
  'ImportPage',
  'ModalMultiSelect',
  'MultiSelect',
  'ModalDateTimePicker',
  'DateTimePicker',
  'InlineEdit',
  'PaymentCardFields',
  'cardBrand',
  'cardCodeLength',
  'formatCardNumber',
  'isCardNumber',
  'formatCardExpiry',
  'isCardExpiry',
  'CARD_BRAND_NAMES',
  'RichTextEditor',
  'RichTextContent',
  'sanitizeRichText',
  'parseRichText',
  'linkHref',
  'VideoPlayer',
  'AudioPlayer',
  'ImageZoom',
  'ImageViewer',
  'ImageCompare',
  'Price',
  'RatingStars',
  'ProductCard',
  'ProductGrid',
  'RadioCards',
  'ProductListPage',
  'ProductDetailPage',
  'CartPage',
  'CheckoutPage',
  'OrderDetailPage',
  'TimeSlots',
  'toICalendar',
  'BookingPage',
  'BookingDetailPage',
  'TableOfContents',
  'ArticleCard',
  'ArticleGrid',
  'richTextOutline',
  'ArticleListPage',
  'ArticlePage',
  'DocsPage',
  'ReactionButton',
  'Post',
  'CommentThread',
  'FeedPage',
  'PostDetailPage',
  'ProfilePage',
  'HeroSection',
  'FeatureSection',
  'TestimonialSection',
  'CtaSection',
  'WaitlistForm',
  'WaitlistPage',
  'ArticleFeedback',
  'NpsSurvey',
  'HelpCenterPage',
  'TicketListPage',
  'TicketDetailPage',
  'ImageCropper',
  'FULL_CROP',
  'cropPixels',
  'renderImage',
  'ImageAdjustPanel',
  'ImageFilterPicker',
  'ImagePreview',
  'ImageHistogram',
  'IMAGE_FILTERS',
  'NO_ADJUSTMENTS',
  'imageColorMatrix',
  'readImageHistogram',
  'LayerPanel',
  'MaskPainter',
  'renderMask',
  'flattenLayers',
  'PhotoEditorPage',
  'GenerationQueue',
  'ThumbnailGrid',
  'GenerationStudioPage',
  'InpaintPage',
  'Waveform',
  'readAudioPeaks',
  'MediaTimeline',
  'Mixer',
  'mixerGain',
  'LevelMeter',
  'CaptionEditor',
  'parseCaptions',
  'formatCaptions',
  // ツアー。U-75。
  'Tour',
  // 動画の編集のページ。P-71。
  'VideoEditorPage',
  // 音の編集のページ。P-72。
  'AudioEditorPage',
  // QR コード。U-78。
  'QrCode',
  'qrMatrix',
  'DiffView',
  'diffLines',
  'SignaturePad',
  'signatureSvg',
  'Barcode',
  'barcodeBars',
  'Countdown',
  'SeatMap',
  'Poll',
  'TransferList',
  'Cascader',
  // 2 段階認証の登録。P-73。
  'TwoFactorSetupPage',
  // 請求書。P-74。
  'InvoicePage',
];

let failed = false;
const fail = (message) => {
  failed = true;
  console.error(`  FAIL  ${message}`);
};

console.log('checking dist/');

for (const file of Object.keys(BUDGETS)) {
  if (!existsSync(file)) {
    fail(`${file} is missing. run: npm run build`);
    continue;
  }
  const raw = readFileSync(file);
  const gzipped = gzipSync(raw).length;
  const budget = BUDGETS[file];
  const ok = gzipped <= budget;
  const line = `${file.padEnd(18)} raw ${String(raw.length).padStart(6)} B   gzip ${String(
    gzipped,
  ).padStart(6)} B   budget ${budget} B`;
  if (ok) console.log(`  ok    ${line}`);
  else fail(`${line} (over budget)`);
}

// "use client" は Next.js App Router でクライアント境界を作るために要る。
// rollup が黙って落とすことがあるので、毎回ここで確かめる。
for (const file of ['dist/index.js', 'dist/index.cjs']) {
  if (!existsSync(file)) continue;
  const head = readFileSync(file, 'utf8').slice(0, 20);
  if (head.startsWith('"use client";')) console.log(`  ok    ${file} has "use client"`);
  else fail(`${file} lost the "use client" directive`);
}

if (existsSync('dist/index.js')) {
  const source = readFileSync('dist/index.js', 'utf8');
  const match = source.match(/export\s*\{([\s\S]*?)\}/);
  if (!match) {
    fail('no export block found in dist/index.js');
  } else {
    const exported = new Set(
      match[1]
        .split(',')
        .map((part) => part.trim().split(/\s+as\s+/).pop())
        .filter(Boolean),
    );
    const missing = REQUIRED_EXPORTS.filter((name) => !exported.has(name));
    if (missing.length > 0) fail(`missing exports: ${missing.join(', ')}`);
    else console.log(`  ok    ${REQUIRED_EXPORTS.length} public exports present`);
  }
}

if (existsSync('dist/styles.css')) {
  const css = readFileSync('dist/styles.css', 'utf8');
  const required = [
    '@layer gassan.reset',
    '@starting-style',
    'allow-discrete',
    'overlay',
    'prefers-reduced-motion',
    'prefers-reduced-transparency',
    'forced-colors',
    // L-07。overlay 非対応環境の退出 fallback。落ちると退出が一瞬で消える。
    '[data-exiting]',
    '.g-chart',
  ];
  const missing = required.filter((token) => !css.includes(token));
  if (missing.length > 0) fail(`styles.css is missing: ${missing.join(', ')}`);
  else console.log('  ok    styles.css keeps the required at-rules');
}

// テンプレートの形は器の幅（@container）で決まり、層の順の宣言が先頭にないと読み込む順で崩れる。P-01。
if (existsSync('dist/templates.css')) {
  const css = readFileSync('dist/templates.css', 'utf8');
  const required = ['@layer gassan.reset', '@container', 'forced-colors', '@media print'];
  const missing = required.filter((token) => !css.includes(token));
  if (missing.length > 0) fail(`templates.css is missing: ${missing.join(', ')}`);
  else console.log('  ok    templates.css keeps the required at-rules');
}

/*
 * テンプレートの文言は、まとまりごとの日本語と英語の組に分けてあり、使うテンプレートの束にだけ載る。
 * テンプレートの中で useSite()（全部の文言を既定から解決する）を呼ぶと、どの束にも全部の文言が戻ってくる。
 * 利用者の多くが使う Vite（rollup）で 1 つのテンプレートだけを束ね、ほかのテンプレートの文言が載らないことを確かめる。
 */
if (existsSync('dist/index.js')) {
  const { build } = await import('vite');
  const dist = resolve('dist/index.js');
  const { englishTemplateLabels: en } = await import(pathToFileURL(dist).href);
  const strings = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []);
  // ほかのまとまりにも出てくる言い回しで誤って落ちないよう、そのまとまりにしか無い 12 文字以上の文だけで調べる
  const own = (group) =>
    strings(en[group]).filter((text) => text.length >= 12 && Object.keys(en).every((other) => other === group || !strings(en[other]).some((s) => s.includes(text))));
  const bundle = async (name) => {
    const result = await build({
      configFile: false,
      logLevel: 'silent',
      plugins: [{ name: 'entry', resolveId: (id) => (id === 'entry' ? id : null), load: (id) => (id === 'entry' ? `export { ${name} } from ${JSON.stringify(dist)};` : null) }],
      // アプリ向けのビルドは入口の export を残さない（部品ごと落ちる）ので、ライブラリの使われ方に合わせて残す
      build: { write: false, minify: false, rollupOptions: { input: 'entry', preserveEntrySignatures: 'strict', external: [/^react(-dom)?(\/|$)/] } },
    });
    return (Array.isArray(result) ? result[0] : result).output.map((chunk) => chunk.code ?? '').join('\n');
  };
  for (const [name, self, others] of [
    ['OrderReviewPage', 'orderReview', ['mail', 'members', 'error', 'pricing']],
    ['MailboxPage', 'mail', ['orderReview', 'cookieConsent', 'signIn', 'error']],
  ]) {
    const code = await bundle(name);
    const leaked = others.filter((group) => own(group).some((text) => code.includes(text)));
    if (!own(self).some((text) => code.includes(text))) fail(`${name} だけの束に、自分の文言（${self}）が見つからない（この検査が働いていない）`);
    else if (leaked.length > 0) fail(`${name} だけの束に、ほかのテンプレートの文言（${leaked.join('・')}）が載っている`);
    else console.log(`  ok    ${name} だけの束に、ほかのテンプレートの文言（${others.join('・')}）が載らない`);
  }
}

/*
 * 文書が名指ししている実測バイト数が、いま出た値と一致するか。
 *
 * テスト件数・公開 API 数は check-trace が見ているが、サイズだけは誰も見ていなかった。
 * 実際 ROADMAP の gzip 値は 1 ビルドぶん古いまま残っていた。
 * 「文書の数値は機械が照合する」をサイズにも広げて、手で書いた数字が腐らないようにする。
 */
{
  const claims = [
    { file: 'VERIFICATION.md', dist: 'dist/index.js', label: '`dist/index.js` (ESM)' },
    { file: 'VERIFICATION.md', dist: 'dist/index.cjs', label: '`dist/index.cjs`' },
    { file: 'VERIFICATION.md', dist: 'dist/styles.css', label: '`dist/styles.css`' },
    { file: 'VERIFICATION.md', dist: 'dist/templates.css', label: '`dist/templates.css`' },
  ];
  const group = (n) => n.toLocaleString('en-US');
  let checked = 0;
  for (const claim of claims) {
    if (!existsSync(claim.file) || !existsSync(claim.dist)) continue;
    const doc = readFileSync(claim.file, 'utf8');
    const row = doc.split('\n').find((line) => line.startsWith(`| ${claim.label} |`));
    if (!row) {
      fail(`${claim.file}: ${claim.label} の実測行が見つからない`);
      continue;
    }
    const buf = readFileSync(claim.dist);
    const raw = group(buf.byteLength);
    const gz = group(gzipSync(buf).byteLength);
    if (!row.includes(`${raw} B`) || !row.includes(`${gz} B`)) {
      fail(`${claim.file}: ${claim.label} の実測が古い（いまは raw ${raw} B / gzip ${gz} B）`);
    } else {
      checked += 1;
    }
  }

  // ROADMAP は受け入れ条件として index.js と styles.css の gzip を名指ししている。
  if (existsSync('ROADMAP.md') && existsSync('dist/index.js') && existsSync('dist/styles.css')) {
    const roadmap = readFileSync('ROADMAP.md', 'utf8');
    const js = group(gzipSync(readFileSync('dist/index.js')).byteLength);
    const css = group(gzipSync(readFileSync('dist/styles.css')).byteLength);
    if (!roadmap.includes(`実測 ${js} B / ${css} B`)) {
      fail(`ROADMAP.md: 受け入れ条件の実測が古い（いまは ${js} B / ${css} B）`);
    } else {
      checked += 1;
    }
  }
  if (checked > 0) console.log(`  ok    文書の実測サイズ ${checked} 箇所が今回のビルドと一致`);
}

if (failed) {
  console.error('\ndist check failed.');
  process.exit(1);
}
console.log('\ndist check passed.');
