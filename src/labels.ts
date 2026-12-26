import { createContext, createElement, useContext, type ReactNode } from 'react';

import { japaneseHolidayResolver, type HolidayResolver } from './holidays';
import type { ImageAdjustmentKey, ImageFilterId } from './internal/color-matrix';
import type { DateRangePresetKey } from './internal/dates';
import type { SchedulerView } from './internal/schedule';
import type { ScrollbarVisibility } from './internal/scrollbars';
import { LineBreakContext, type LineBreakMode } from './phrase';
import { DEFAULT_BLOCKED_MESSAGE, DEFAULT_UNRESOLVED_GATE_MESSAGE, type MotionPreset } from './types';

/**
 * 画面に出る文字列と読み上げ専用文字列の集合。
 *
 * ライブラリ内に日本語をベタ書きすると、英語プロダクトで使えないだけでなく、
 * 「読み上げ用の文言だけ差し替えたい」という現場の要求にも応えられない。
 * 既定は日本語。English は `englishLabels` を Provider に渡す。
 */
export interface GassanLabels {
  close: string;
  back: string;
  previous: string;
  next: string;
  /** スクロール領域のアクセシブルネーム。B-03。 */
  body: string;
  expandTitle: string;
  collapseTitle: string;
  /** 本文末尾のセンチネルに置く読み上げテキスト。G-05。 */
  endOfContent: string;
  /** dismiss を拒否したときの既定文言。L-10。 */
  blocked: string;
  /** 読了ゲートの既定理由。 */
  unreadReason: string;
  /** 同意ゲートの既定理由。 */
  unconsentedReason: string;
  /**
   * 条件が確定できないときの理由。G-12。
   * 未登録のゲート名を参照したときと、登録が出揃う前（SSR・初回レンダー）に出る。
   */
  unresolvedReason: string;
  loading: string;
  cancel: string;
  ok: string;
  required: string;
  optional: string;
  /** 「5ステップ中2ステップ目」。H-06。 */
  step: (current: number, total: number) => string;
  /** 「5件中2件目」。B-12。 */
  galleryPosition: (current: number, total: number) => string;
  /** Modal.Chart の元データを開く disclosure の既定文言。B-14。 */
  chartData: string;
  /** シートのつまみのアクセシブルネーム。H-09。 */
  sheetHandle: string;
  /** ディテントの呼び名。読み上げと aria-valuetext に使う。M-03。 */
  detent: (token: 'peek' | 'half' | 'full') => string;
  /** ディテントが変わったときの通知。M-03。 */
  detentChanged: (name: string) => string;
  /**
   * 日付と大きさの書式に使うロケール（BCP 47）。カレンダーの月名・曜日もここから引く。I-13 / I-14。
   * 'th' ならタイの仏暦で出る。
   */
  locale: string;
  /** セレクト・コンボボックス・日付の、まだ選んでいないときの表示。I-11。 */
  choose: string;
  /** コンボボックスで候補が 1 つも当たらないとき。I-12。 */
  noResults: string;
  /** 検索欄の入力を消すボタン。I-05。 */
  clear: string;
  /** パスワードを見せるトグル（aria-pressed で状態を持つので、文言は 1 つ）。I-04。 */
  showPassword: string;
  /** 数値ステッパーのボタン。I-07。 */
  increment: string;
  decrement: string;
  /** 2 つ摘みのスライダーの摘み。I-10。 */
  rangeStart: string;
  rangeEnd: string;
  /** 評価の各選択肢の名前。「5 段階中 3」。I-09。 */
  rating: (value: number, max: number) => string;
  /** カレンダーの月送り。I-13。 */
  previousMonth: string;
  nextMonth: string;
  /** ファイルの受け皿。I-14。 */
  dropFiles: string;
  chooseFiles: string;
  removeFile: (name: string) => string;
  /**
   * 日付の脇に出す祝日の名前（日付 → 名前、祝日でなければ null）。null なら祝日を出さない。I-16。
   * 日本語の既定は日本の祝日（japaneseHolidayResolver）、英語の既定は null。
   */
  holidays: HolidayResolver | null;
  /** カレンダーの「今日」。I-18。 */
  today: string;
  /** 月の一覧での年送りと、年の一覧での 12 年送り。I-18。 */
  previousYear: string;
  nextYear: string;
  previousYears: string;
  nextYears: string;
  /** 見出しのボタン。押すと月の一覧・年の一覧へ移る。引数はいまの見出し（「2026年10月」）。I-18。 */
  chooseMonth: (current: string) => string;
  chooseYear: (current: string) => string;
  /** 期間の両端。日の読み上げ名に添える。I-17。 */
  startDate: string;
  endDate: string;
  /** いまどちらの端を選ぶ番か。role="status" で伝える。I-17。 */
  pickStart: string;
  pickEnd: string;
  /** 期間をまだ選んでいないときの表示。I-17。 */
  chooseRange: string;
  /** 印（marks）の付いた日の読み上げ。I-19。 */
  marked: string;
  /** よく使う期間の名前。I-17。 */
  rangePreset: (key: DateRangePresetKey) => string;
  /** 時刻の選択の列の名前（listbox の名前）。I-20。 */
  hour: string;
  minute: string;
  dayPeriod: string;
  /** 時刻の選択の「現在時刻」。I-20。 */
  now: string;
  /** 時刻の選択の窓の名前。I-20。 */
  chooseTime: string;
  /** 色の選択の窓の名前・彩度と明るさの面（2 次元のスライダー）・色相・16 進数の欄・よく使う色の並びの名前。I-23。 */
  chooseColor: string;
  saturationBrightness: string;
  twoDimensionalSlider: string;
  saturationBrightnessValue: (saturation: number, brightness: number) => string;
  hue: string;
  hueValue: (degrees: number) => string;
  hexColor: string;
  swatches: string;
  /** トーストの領域の名前（region のランドマーク）。N-05。 */
  notifications: string;
  /** トーストの × ボタン。N-04。 */
  closeNotification: string;
  /** CopyButton の名前と、写したあと・写せなかったときの知らせ。U-03。 */
  copy: string;
  copied: string;
  copyFailed: string;
  /** コードの塊の名前（見出しが無いとき・あるとき）と、写すボタンの名前。U-30。 */
  code: string;
  codeOf: (title: string) => string;
  copyCode: string;
  /** 通知の一覧を開くボタンの名前（未読があるとき）・すべて既読にするボタン・空のとき・未読の印の読み上げ。U-32。 */
  notificationsUnread: (count: number) => string;
  markAllRead: string;
  noNotifications: string;
  unreadMark: string;
  /** はじめのチェックリストの進み具合と、手順の状態の読み上げ。U-33。 */
  checklistProgress: (done: number, total: number) => string;
  checklistDone: string;
  checklistTodo: string;
  /** AvatarGroup の「+3」の読み上げ名。U-05。 */
  moreCount: (count: number) => string;
  /** パンくずリストとページ送りの nav の名前。U-22 / U-23。 */
  breadcrumbs: string;
  pagination: string;
  /** ページ送りの前後のボタンと、番号の読み上げ名（「3ページ目」）。U-23。 */
  previousPage: string;
  nextPage: string;
  pageNumber: (page: number) => string;
  /** 手順の表示で、目に見えない状態（完了・進行中・未着手）を読み上げに添える。U-24。 */
  stepStatus: (state: 'complete' | 'current' | 'upcoming') => string;
  /** タグの入力の × ボタンと、足した・取り除いたときの知らせ。I-21。 */
  removeTag: (tag: string) => string;
  tagAdded: (tag: string) => string;
  tagRemoved: (tag: string) => string;
  /** パスワードの強さ（0〜4）と、既定の条件の文。条件を満たしたか・まだかの読み上げ。I-22。 */
  passwordStrength: (score: 0 | 1 | 2 | 3 | 4) => string;
  passwordLength: (min: number) => string;
  passwordNumber: string;
  passwordSymbol: string;
  passwordCase: string;
  ruleMet: string;
  ruleUnmet: string;
  /** 表の行の選択（見出しのチェックボックス・選ぶ列の見出し・選んだ数の読み上げ・選択を外すボタン）。U-26。 */
  selectAll: string;
  selectRows: string;
  selectedCount: (count: number) => string;
  clearSelection: string;
  /** 並べ替えたことの読み上げ。column は列の見出しの文字。U-26。 */
  sortedBy: (column: string, direction: 'ascending' | 'descending') => string;
  /** 行の操作の列の見出し（読み上げだけ）。U-26。 */
  rowActions: string;
  /** 表に行が無いときの既定の文。U-26。 */
  emptyTable: string;
  /** コマンドパレットの名前と、検索欄の既定の案内。U-27。 */
  commandPalette: string;
  commandPlaceholder: string;
  /** 当てはまった候補の数の読み上げ（0 なら当てはまるものが無いこと）。U-27。 */
  commandResults: (count: number) => string;
  /** 下端のキーの案内（↑↓ と Enter の意味）。Esc は close を使う。U-27。 */
  commandMove: string;
  commandSelect: string;
  /** グラフの役割の説明（aria-roledescription）と、凡例の名前。Q-01 / Q-11。 */
  chart: string;
  legend: string;
  /** 元データの表の見出し（項目の列・値・割合）。Q-01。 */
  chartCategory: string;
  chartValue: string;
  chartShare: string;
  /** 元データの表の器の名前（グラフの名前と同じにすると、入れ子の group が同じ名前になる）。Q-01。 */
  chartTable: (name: string) => string;
  /** ドーナツの真ん中の既定（合計）。Q-05。 */
  total: string;
  /** 値の欠けた点と、データの無いグラフ。Q-02。 */
  noValue: string;
  noData: string;
  /** 点の読み上げ（「3月: 売上 120万、費用 80万」）。entries は系列の名前と書式を当てた値の組。Q-02。 */
  chartPoint: (x: string, entries: readonly (readonly [string, string])[]) => string;
  /** 小さな推移の読み上げ（最小・最大・最新）。Q-06。 */
  sparkline: (summary: { min: string; max: string; last: string }) => string;
  /** 散布図の点の名前に系列を添える（「A 社（製造業）」）。Q-13。 */
  chartGroup: (item: string, group: string) => string;
  /** ヒートマップの升の名前（行と列）と、色の段の両端の語。Q-15。 */
  heatmapCell: (row: string, column: string) => string;
  heatmapLess: string;
  heatmapMore: string;
  /** ウォーターフォールの色の意味（凡例）と、点の読み上げの増減・累計。合計の棒は total。Q-16。 */
  waterfallIncrease: string;
  waterfallDecrease: string;
  waterfallChange: string;
  waterfallRunning: string;
  /** パレート図の累積比率の線と、目安に届く上位の項目の数（「上位 3 項目で全体の 82%」）。Q-17。 */
  paretoCumulative: string;
  paretoVital: (count: number, share: string) => string;
  /** ファネルの段の割合（最初の段に対して・前の段から）。Q-18。 */
  funnelOfFirst: (share: string) => string;
  funnelFromPrevious: (share: string) => string;
  /** 特性要因図の役割の説明（aria-roledescription）、特性（魚の頭）と要因の一覧の名前。Q-19。 */
  fishbone: string;
  fishboneEffect: string;
  fishboneCauses: string;
  /** ガントチャートの役割の説明（aria-roledescription）、タスクの列の見出し、期間・マイルストーン・進み具合の読み上げ、今日の線。Q-20。 */
  gantt: string;
  ganttTask: string;
  ganttPeriod: (start: string, end: string, days: number) => string;
  ganttMilestone: (date: string) => string;
  ganttProgress: (share: string) => string;
  /** タスクの行の読み上げ（名前に期間と進み具合を続ける）。 */
  ganttRow: (task: string, details: readonly string[]) => string;
  ganttToday: string;
  /** カルーセルとスライドの役割の説明（aria-roledescription）。U-28。 */
  carousel: string;
  slide: string;
  /** スライドを選ぶ点の名前と、点の並びの名前。U-28。 */
  slideNumber: (n: number) => string;
  slidePicker: string;
  /** 自動再生を始める・止めるボタンの名前。U-29。 */
  startRotation: string;
  stopRotation: string;
  /** 入力欄の名前・送信・生成を止めるボタンの名前。E-05 / E-06。 */
  message: string;
  send: string;
  stop: string;
  /** 自分のメッセージの状態（送信中・失敗・既読）と、失敗したときのボタン。E-03。 */
  sending: string;
  sendFailed: string;
  retry: string;
  read: string;
  /** 編集したメッセージの印。E-02。 */
  edited: string;
  /** 日付の区切り（今日は today を使う）。E-01。 */
  yesterday: string;
  /** 下に新しいメッセージがあるときのボタン。E-04。 */
  newMessages: (count: number) => string;
  /** 新着の区切りの線。E-01。 */
  unread: string;
  /** 前のメッセージを読み込むボタン。E-04。 */
  loadOlder: string;
  /** 入力中の人（1 人・2 人・3 人以上で言い方を変える）。E-07。 */
  typing: (names: readonly string[]) => string;
  /** 入力欄の下のキーの案内（'enter' は Enter で送信、'mod+enter' は Ctrl / ⌘ + Enter で送信）。E-05。 */
  sendHint: (mode: 'enter' | 'mod+enter') => string;
  /** 質問の例の並びの名前。E-08。 */
  suggestions: string;
  /** チャットのウィジェットの起点の名前（開く・閉じる）と、未読の数の言い方。E-09。 */
  chatOpen: string;
  chatClose: string;
  chatUnread: (count: number) => string;
  /** 小窓と右側の面を切り替えるボタン。E-09。 */
  chatExpand: string;
  chatCollapse: string;
  /** 起点の横のあいさつを消すボタン。E-09。 */
  chatDismissGreeting: string;
  /** 郵便番号と住所の欄の名前。I-27。 */
  postalCode: string;
  prefecture: string;
  addressCity: string;
  addressLine1: string;
  addressLine2: string;
  /** 郵便番号から住所を探している間・入れた後・見つからない・失敗・候補が複数のときの知らせ。I-27。 */
  addressSearching: string;
  addressFilled: (address: string) => string;
  addressNotFound: string;
  addressLookupFailed: string;
  addressCandidates: string;
  /** 姓と名、フリガナ（カタカナかひらがなか）の欄の名前。I-28。 */
  familyName: string;
  givenName: string;
  nameKana: (part: 'family' | 'given', script: 'katakana' | 'hiragana') => string;
  /** 生年月日の年・月・日の選択の名前、和暦を添えた年、満年齢。I-29。 */
  birthYear: string;
  birthMonth: string;
  birthDay: string;
  withEra: (year: string, era: string) => string;
  age: (years: number) => string;
  /** メールアドレスの打ち間違いの候補とそれに直すボタン、携帯会社のメールへの注意（sender は送り主）。I-30。 */
  emailSuggestion: (email: string) => string;
  emailSuggestionApply: string;
  emailCarrierNotice: (sender: string | undefined) => string;
  /** 銀行口座の欄の名前と預金種目、ゆうちょ銀行の記号・番号と振込用の店名・口座番号。I-31。 */
  bank: string;
  bankBranch: string;
  accountType: string;
  accountTypeName: (type: 'ordinary' | 'checking' | 'savings') => string;
  accountNumber: string;
  accountHolder: string;
  yuchoSymbol: string;
  yuchoNumber: string;
  yuchoTransfer: (branch: string, type: string, number: string) => string;
  /** 仕切りが読む面の大きさ（px）と、畳んでいるときの言い方。U-37。 */
  paneSize: (px: number) => string;
  paneCollapsed: string;
  /** 並べ替えのつまみの名前と、つまみから開くメニューの項目。向き（縦・横）に依らない言い方にする。U-40。 */
  reorderItem: (name: string) => string;
  moveBackward: string;
  moveForward: string;
  moveToStart: string;
  moveToEnd: string;
  /** ほかの束（かんばんの列）へ移す項目。U-41。 */
  moveToGroup: (group: string) => string;
  /** 動かした後の読み上げ。position は 1 から数える。 */
  itemMoved: (name: string, position: number, total: number) => string;
  itemMovedToGroup: (name: string, group: string, position: number, total: number) => string;
  /** 予定表の頭の帯の名前と、表示の切り替え（まとまりの名前と、それぞれの表示の名前）。U-42。 */
  schedulerToolbar: string;
  schedulerView: string;
  schedulerViewName: (view: SchedulerView) => string;
  /** 前へ・次へのボタンの名前。表示に合わせて「前の月」「前の週」「前の日」と言い分ける。 */
  schedulerPrevious: (view: SchedulerView) => string;
  schedulerNext: (view: SchedulerView) => string;
  /** 終日の予定の時刻の欄と、時間の表の上の行の名前。 */
  allDay: string;
  /** 時間の表（押して時間帯を選ぶ升）の名前。 */
  schedulerSlots: string;
  /** その日の予定の数（日の升の読み上げ名と、「ほか」のボタンの名前に入る）。 */
  schedulerEventCount: (count: number) => string;
  /** 一覧の表示で、その期間に予定が無いとき。 */
  schedulerEmpty: string;
  /** 予定の始まりと終わりのつなぎ方（「10:00〜11:30」「10月21日(水)〜10月23日(金)」）。両端の書き方は Intl に任せる。 */
  schedulerRange: (start: string, end: string) => string;
  /** 予定を動かした・長さを変えた後の読み上げ。when は新しい日時。U-43。 */
  schedulerChanged: (title: string, when: string) => string;
  /** 動かせる予定に添える、キーの使い方（説明として読まれる）。 */
  schedulerMoveHint: string;
  /** ファイルの一覧の列の見出し。U-44。 */
  fileName: string;
  fileType: string;
  fileModified: string;
  fileSize: string;
  /** フォルダの名前の前に、読み上げだけで添える語。 */
  folder: string;
  /** 項目ごとのメニューの起点（「…」）の名前。 */
  fileActions: (name: string) => string;
  /** アップロードの一覧の名前と、進み具合のまとめ（「3 件中 2 件が完了、1 件が失敗」）。U-45。 */
  uploads: string;
  uploadSummary: (done: number, total: number, failed: number) => string;
  uploadStatus: (status: UploadStatus) => string;
  /** やめる・やり直すボタンの名前。 */
  uploadCancel: (name: string) => string;
  uploadRetry: (name: string) => string;
  /** 日時の欄の、時刻の側の名前。I-39。 */
  time: string;
  /** その場の編集。表示のボタンの名前（「タイトル「四半期の計画」を編集」）・保存・空のときの文・保存に失敗したときの文。I-40。 */
  editValue: (label: string, value: string) => string;
  save: string;
  notSet: string;
  saveFailed: string;
  /** カードの欄の名前と説明。セキュリティコードの説明は桁数（3 か 4）で言い分ける。I-41。 */
  cardNumber: string;
  cardExpiry: string;
  cardExpiryPlaceholder: string;
  cardCode: string;
  cardCodeHelp: (digits: number) => string;
  cardName: string;
  /** 番号から見分けたブランドの読み上げ（「Visa のカード」）。 */
  cardBrand: (name: string) => string;
  /** リッチテキストの欄のツールバーの名前。I-42。 */
  richTextToolbar: string;
  /** ツールバーの中のまとまりの名前（文字の飾り・段の種類・取り消しとやり直し）。 */
  richTextGroupText: string;
  richTextGroupBlock: string;
  richTextGroupHistory: string;
  /** 道具の名前。印だけのボタンの名前と、吹き出しになる。 */
  richTextBold: string;
  richTextItalic: string;
  richTextUnderline: string;
  richTextStrike: string;
  richTextHeading: string;
  richTextSubheading: string;
  richTextBulletList: string;
  richTextNumberList: string;
  richTextQuote: string;
  richTextCodeBlock: string;
  richTextLink: string;
  richTextUndo: string;
  richTextRedo: string;
  /** リンク先を入れる窓の、欄の名前・ボタン・使えないリンク先のエラー。 */
  richTextLinkUrl: string;
  richTextLinkApply: string;
  richTextLinkRemove: string;
  richTextLinkInvalid: string;
  /** 動画・音声のプレーヤーの、再生と一時停止のボタンの名前（押すと起きることを名前にする）。U-46 / U-47。 */
  mediaPlay: string;
  mediaPause: string;
  /** 再生位置のつまみの名前。 */
  mediaSeek: string;
  /** 時間の読み上げ（「1 時間 2 分 3 秒」）。上の単位は、0 なら省く。 */
  mediaTime: (hours: number, minutes: number, seconds: number) => string;
  /** 再生位置の読み上げ（「4 分 56 秒のうち 1 分 23 秒」）。渡るのは mediaTime の結果。 */
  mediaPosition: (elapsed: string, total: string) => string;
  /** ミュートのボタン（押された状態で伝える）と、音量のつまみの名前。 */
  mediaMute: string;
  mediaVolume: string;
  /** 再生速度のボタンの名前（いまの速度を添える。「再生速度（1.5×）」）。渡るのは mediaRate の結果。 */
  mediaSpeed: (rate: string) => string;
  /** 速度の書き方（「1.5×」）。ボタンに出す字と、選ぶ項目の名前になる。小数点の書き方が違う言語はここで直す。 */
  mediaRate: (rate: number) => string;
  /** 字幕のボタンの名前と、字幕を出さない項目の名前。 */
  mediaCaptions: string;
  mediaCaptionsOff: string;
  /** 全画面のボタンの名前（押された状態で伝える）。 */
  mediaFullscreen: string;
  /** 読めなかったときの文。 */
  mediaError: string;
  /** 拡大できる画像（U-48）の、送れる窓の名前と、ボタンの名前。 */
  zoomView: string;
  zoomIn: string;
  zoomOut: string;
  zoomReset: string;
  /** 拡大率の読み上げ（「拡大率 150%」）。 */
  zoomLevel: (percent: number) => string;
  /** 前後の比較（U-50）の、絵に重ねる札の既定。 */
  compareBefore: string;
  compareAfter: string;
  /** 仕切りのつまみの名前と、位置の読み上げ（「前 40%・後 60%」）。渡るのは、札の文と、前の絵が見えている割合。 */
  comparePosition: string;
  compareValue: (before: string, after: string, percent: number) => string;
  /** 価格の表示（U-51）で、値引きの前の金額を添えるときに、2 つの金額を言い分ける見えない文。 */
  priceNow: string;
  priceWas: string;
  /** 評価の表示（U-52）の名前（「5段階中4.2（128件の評価）」）。value は書式を整えた数。count は渡されたときだけ。 */
  ratingOf: (value: string, max: number, count: number | undefined) => string;
  /** 目次（U-54）の見出しで、nav の名前。 */
  tableOfContents: string;
  /** 記事のカード（U-55）の、読むのにかかる時間（「5分で読めます」）。 */
  readingTime: (minutes: number) => string;
  /** 投稿（U-57）とコメント（U-58）の、押して切り替えるボタンの名前。 */
  like: string;
  repost: string;
  bookmark: string;
  /** 返信のリンクとボタンの名前。 */
  reply: string;
  /** 投稿・コメントのメニューを開くボタンの名前（「その他の操作: 佐藤 あおい」）。 */
  moreActionsFor: (name: string) => string;
  /** 返信の欄の名前（「佐藤 あおいさんへの返信」）。 */
  replyTo: (name: string) => string;
  /** 返信を送るボタン。 */
  sendReply: string;
  /** 返信を畳むボタンの名前（「返信 3件」）。開閉は aria-expanded で伝えるので、名前は変えない。 */
  replyCount: (count: number) => string;
  /** まだ読み込んでいない返信を出すボタン（「ほかの返信を表示（5件）」）。 */
  moreReplies: (count: number) => string;
  deletedComment: string;
  /** 返信を送った後に読み上げる文。 */
  replySent: string;
  /** 「役に立ちましたか」の問い（U-59）と、その答えのボタン。 */
  helpfulQuestion: string;
  helpfulYes: string;
  helpfulNo: string;
  /** 答えた後のお礼。 */
  helpfulThanks: string;
  /** ひとことの欄の名前。「はい」の後と、「いいえ」の後。 */
  helpfulCommentYes: string;
  helpfulCommentNo: string;
  /** ひとことを送った後の文。 */
  helpfulSent: string;
  /** 勧める可能性のアンケート（I-46）の問い、0 の側と 10 の側の言葉。 */
  npsQuestion: string;
  npsLow: string;
  npsHigh: string;
  /** 点数を選ばずに送ったときの文。 */
  npsRequired: string;
  /** 理由の欄の名前。 */
  npsComment: string;
  npsThanks: string;
  /** 切り抜き（U-60）の、枠を動かすボタンの名前。 */
  cropArea: string;
  /** つまみの名前。動かす辺を、上下（vertical）と左右（horizontal）で受け取る。両方あれば角。 */
  cropHandle: (vertical: 'top' | 'bottom' | null, horizontal: 'left' | 'right' | null) => string;
  /** 枠とつまみの説明（キーでの動かし方）。 */
  cropKeys: string;
  /** キーやボタンで変えた後に読み上げる、範囲の位置と大きさ（画素）。 */
  cropStatus: (pixels: { x: number; y: number; width: number; height: number }) => string;
  /** ツールバーの名前と、その中のボタン（回転・反転・リセット）。 */
  cropTools: string;
  rotateLeft: string;
  rotateRight: string;
  flipHorizontal: string;
  flipVertical: string;
  /** 編集を初めの値に戻すボタン（切り抜き・色の調整）。 */
  reset: string;
  /** 数値の欄のまとまりの名前と、欄の名前。 */
  cropFields: string;
  cropLeft: string;
  cropTop: string;
  cropWidth: string;
  cropHeight: string;
  /** 色の調整のスライダーの名前。U-61。 */
  imageAdjustment: (key: ImageAdjustmentKey) => string;
  /** 組み込みのフィルターの名前（利用側のフィルターは、自分の label を持つ）。U-62。 */
  imageFilter: (id: ImageFilterId) => string;
  /** ヒストグラムの読み上げ（輝度で見た、暗い所・中間・明るい所の画素の割合。百分率）。U-64。 */
  histogramSummary: (shares: { shadows: number; midtones: number; highlights: number }) => string;
  /** レイヤーの一覧。U-65。不透明度のスライダー・名前の欄・選ぶボタン・表示とロックの切り替えの名前。 */
  layerOpacity: string;
  layerName: string;
  /** 名前を空にして保存しようとしたとき。 */
  layerNameRequired: string;
  layerSelect: (name: string) => string;
  layerShow: (name: string) => string;
  layerLock: (name: string) => string;
  /** マスクのブラシ。U-66。塗る面のボタンの名前と、そのキー操作の説明。 */
  maskSurface: string;
  maskKeys: string;
  /** ツールバーの名前と、道具・太さ・全部消すボタンの名前。 */
  maskTools: string;
  maskBrush: string;
  maskEraser: string;
  maskSize: string;
  maskClear: string;
  /** 線を足した・戻した・消した後の読み上げ（線の本数）。 */
  maskStatus: (strokes: number) => string;
  /** 生成の待ち行列の名前と、進み具合のまとめ（「残り 3 件、1 件が失敗」。残りも失敗も無ければ「すべて完了」）。U-67。 */
  generations: string;
  generationSummary: (remaining: number, failed: number) => string;
  generationStatus: (status: GenerationStatus) => string;
  /** やめる・やり直すボタンの名前。 */
  generationCancel: (name: string) => string;
  generationRetry: (name: string) => string;
  /** 波形の、範囲の 2 つの摘みの名前（U-69）。 */
  waveformStart: string;
  waveformEnd: string;
  /** タイムライン（U-70）。操作の帯の名前・分割のボタン・動かせるクリップに添える説明・動かした後の読み上げ。 */
  timelineTools: string;
  timelineSplit: string;
  timelineMoveHint: string;
  timelineChanged: (title: string, track: string, range: string) => string;
  /** タイムラインのマーカー（U-74）。段の名前・付けるボタン・動かせるマーカーに添える説明・動かした後と、付けた後の読み上げ。 */
  timelineMarkers: string;
  timelineMarkerAdd: string;
  timelineMarkerHint: string;
  timelineMarkerMoved: (title: string, time: string) => string;
  timelineMarkerAdded: (title: string, time: string) => string;
  /** タイムラインの、選んだクリップを消すボタン（U-76）。 */
  timelineRemove: string;
  /** 消せるクリップに添える説明。 */
  timelineRemoveHint: string;
  timelineRemoved: (title: string) => string;
  /** ツアー（U-75）の、最後の手順のボタン。 */
  tourDone: string;
  /**
   * 差分の表示（U-79）。足した行と消した行の数・違いが無いとき・変わらない行を出す切り替え（押すと字が替わる）・
   * 省いた行の数・行の印（読み上げ）・列の名前（読み上げ）。
   */
  diffSummary: (added: number, removed: number) => string;
  diffNone: string;
  diffShowAll: string;
  diffShowChanges: string;
  diffSkipped: (count: number) => string;
  diffAdded: string;
  diffRemoved: string;
  diffBeforeLine: string;
  diffAfterLine: string;
  diffChange: string;
  diffContent: string;
  /**
   * 署名の欄（U-80）。書く面の名前（読み上げ）・キーでの書き方（面の説明）・空のときに枠の中に出す字・全部を消すボタン・
   * 線を足した・戻した・消した後の知らせ（0 は空）。「元に戻す」は richTextUndo を使う。
   */
  signatureSurface: string;
  signatureKeys: string;
  signaturePlaceholder: string;
  signatureClear: string;
  signatureStatus: (strokes: number) => string;
  /** 残り時間（U-82）。節目の知らせ（label は部品の名前、text は「10 分」のような残り）と、終わりの知らせ。 */
  countdownRemaining: (label: string, text: string) => string;
  countdownDone: (label: string) => string;
  /** 座席の表（U-83）。席の名前（notes は、区分と「予約済み」）、凡例の 3 語、上限で選べなかったときの知らせ。 */
  seatMapSeat: (row: string, seat: string, notes: readonly string[]) => string;
  seatMapAvailable: string;
  seatMapSelected: string;
  seatMapTaken: string;
  seatMapMax: (max: number) => string;
  /** 投票（U-84）。送るボタン、選ばずに送ったときの文、票の数、自分が投票した選択肢の印、締め切りの文。 */
  pollVote: string;
  pollRequired: string;
  pollVotes: (count: number) => string;
  pollYours: string;
  pollClosed: string;
  /** 振り分けの一覧（U-85）。2 つの一覧の見出し、間のボタン、一覧の説明（印を付けた数と全体の数）、移した知らせ、空の一覧の文。 */
  transferAvailable: string;
  transferChosen: string;
  transferAdd: string;
  transferRemove: string;
  transferAddAll: string;
  transferRemoveAll: string;
  transferCount: (marked: number, total: number) => string;
  transferMoved: (count: number, added: boolean) => string;
  transferEmpty: string;
  /** ミキサー（U-71）とレベルメーター（U-72）。左右の位置の名前と読み（-100〜100。0 は真ん中）・ソロ・メーターの名前・音割れ。 */
  mixerPan: string;
  mixerPanValue: (percent: number) => string;
  mixerSolo: string;
  mixerLevel: string;
  levelOver: string;
  /**
   * 字幕の編集（U-73）。行の名前（「字幕 3」）・欄の名前・その時間へ動かすボタン・行を消すボタン・足すボタン・空のとき・
   * 行の下に出す知らせ（終了が開始より前・前の行と重なる）・読み上げ（足した・消した）。
   */
  captionRow: (index: number) => string;
  captionStart: string;
  captionEnd: string;
  captionText: string;
  captionSeek: string;
  captionRemove: string;
  captionAdd: string;
  captionEmpty: string;
  captionEndBeforeStart: string;
  captionOverlap: string;
  captionAdded: (index: number) => string;
  captionRemoved: (index: number) => string;
}

/** アップロードの段階。待機中・送っている途中・完了・失敗。 */
export type UploadStatus = 'queued' | 'uploading' | 'done' | 'error';

/** 生成の段階。待機中・作っている途中・完了・失敗。 */
export type GenerationStatus = 'queued' | 'running' | 'done' | 'error';

export const japaneseLabels: GassanLabels = {
  close: '閉じる',
  back: '戻る',
  previous: '前へ',
  next: '次へ',
  body: '本文',
  expandTitle: 'タイトルの全文を表示',
  collapseTitle: 'タイトルを折りたたむ',
  endOfContent: '本文の終わりです。',
  blocked: DEFAULT_BLOCKED_MESSAGE,
  unreadReason: '本文を最後までお読みください。',
  unconsentedReason: '内容に同意すると次へ進めます。',
  unresolvedReason: DEFAULT_UNRESOLVED_GATE_MESSAGE,
  loading: '処理中',
  cancel: 'キャンセル',
  ok: 'OK',
  required: '必須',
  optional: '任意',
  step: (current, total) => `${total}ステップ中${current}ステップ目`,
  galleryPosition: (current, total) => `${total}件中${current}件目`,
  chartData: '元データを表示',
  sheetHandle: 'シートの高さを変える',
  detent: (token) => ({ peek: '最小', half: '中', full: '最大' })[token],
  detentChanged: (name) => `シートの高さ: ${name}`,
  locale: 'ja-JP',
  choose: '選んでください',
  noResults: '一致する候補がありません',
  clear: '入力を消す',
  showPassword: 'パスワードを表示',
  increment: '増やす',
  decrement: '減らす',
  rangeStart: '下限',
  rangeEnd: '上限',
  rating: (value, max) => `${max}段階中${value}`,
  previousMonth: '前の月',
  nextMonth: '次の月',
  dropFiles: 'ここにファイルをドロップ',
  chooseFiles: 'ファイルを選ぶ',
  removeFile: (name) => `${name} を取り除く`,
  holidays: japaneseHolidayResolver(),
  today: '今日',
  previousYear: '前の年',
  nextYear: '次の年',
  previousYears: '前の12年',
  nextYears: '次の12年',
  chooseMonth: (current) => `${current}。月を選ぶ`,
  chooseYear: (current) => `${current}。年を選ぶ`,
  startDate: '開始日',
  endDate: '終了日',
  pickStart: '開始日を選んでください',
  pickEnd: '終了日を選んでください',
  chooseRange: '期間を選ぶ',
  marked: '予定あり',
  rangePreset: (key) =>
    ({ today: '今日', yesterday: '昨日', last7: '過去7日間', last30: '過去30日間', thisMonth: '今月', lastMonth: '先月' })[key],
  hour: '時',
  minute: '分',
  dayPeriod: '午前・午後',
  now: '現在時刻',
  chooseTime: '時刻を選ぶ',
  chooseColor: '色を選ぶ',
  saturationBrightness: '彩度と明るさ',
  twoDimensionalSlider: '2 次元のスライダー',
  saturationBrightnessValue: (saturation, brightness) => `彩度 ${String(saturation)}%、明るさ ${String(brightness)}%`,
  hue: '色相',
  hueValue: (degrees) => `${String(degrees)} 度`,
  hexColor: '16 進数のカラーコード',
  swatches: 'よく使う色',
  notifications: '通知',
  closeNotification: '通知を閉じる',
  copy: 'コピー',
  copied: 'コピーしました',
  copyFailed: 'コピーできませんでした',
  code: 'コード',
  codeOf: (title) => `${title} のコード`,
  copyCode: 'コードをコピー',
  notificationsUnread: (count) => `通知 未読 ${count}件`,
  markAllRead: 'すべて既読にする',
  noNotifications: '新しい通知はありません',
  unreadMark: '未読',
  checklistProgress: (done, total) => `${done} / ${total} 完了`,
  checklistDone: '完了',
  checklistTodo: '未完了',
  moreCount: (count) => `ほか${String(count)}人`,
  breadcrumbs: 'パンくずリスト',
  pagination: 'ページ送り',
  previousPage: '前のページ',
  nextPage: '次のページ',
  pageNumber: (page) => `${String(page)}ページ目`,
  stepStatus: (state) => ({ complete: '完了', current: '進行中', upcoming: '未着手' })[state],
  removeTag: (tag) => `${tag} を取り除く`,
  tagAdded: (tag) => `${tag} を追加しました`,
  tagRemoved: (tag) => `${tag} を取り除きました`,
  passwordStrength: (score) => (['弱すぎる', '弱い', '普通', '強い', 'とても強い'] as const)[score],
  passwordLength: (min) => `${String(min)} 文字以上`,
  passwordNumber: '数字を含む',
  passwordSymbol: '記号を含む',
  passwordCase: '大文字と小文字を含む',
  ruleMet: '満たしています',
  ruleUnmet: 'まだ満たしていません',
  selectAll: 'すべて選択',
  selectRows: '選択',
  selectedCount: (count) => (count === 0 ? '選択を解除しました' : `${String(count)} 件を選択中`),
  clearSelection: '選択を解除',
  sortedBy: (column, direction) => `${column}で${direction === 'ascending' ? '昇順' : '降順'}に並べ替えました`,
  rowActions: '操作',
  emptyTable: '表示するものがありません',
  commandPalette: 'コマンドパレット',
  commandPlaceholder: 'コマンドを探す',
  commandResults: (count) => (count === 0 ? '一致する候補がありません' : `${String(count)} 件の候補`),
  commandMove: '移動',
  commandSelect: '選ぶ',
  chart: 'グラフ',
  legend: '凡例',
  chartCategory: '項目',
  chartValue: '値',
  chartShare: '割合',
  chartTable: (name) => `${name}の元データ`,
  total: '合計',
  noValue: 'なし',
  noData: 'データがありません',
  chartPoint: (x, entries) => `${x}: ${entries.map(([name, value]) => `${name} ${value}`).join('、')}`,
  sparkline: ({ min, max, last }) => `最小 ${min}、最大 ${max}、最新 ${last}`,
  chartGroup: (item, group) => `${item}（${group}）`,
  heatmapCell: (row, column) => `${row}・${column}`,
  heatmapLess: '少ない',
  heatmapMore: '多い',
  waterfallIncrease: '増加',
  waterfallDecrease: '減少',
  waterfallChange: '増減',
  waterfallRunning: '累計',
  paretoCumulative: '累積比率',
  paretoVital: (count, share) => `上位 ${String(count)} 項目で全体の ${share}`,
  funnelOfFirst: (share) => `最初の段の ${share}`,
  funnelFromPrevious: (share) => `前の段から ${share}`,
  fishbone: '特性要因図',
  fishboneEffect: '特性',
  fishboneCauses: '要因',
  gantt: 'ガントチャート',
  ganttTask: 'タスク',
  ganttPeriod: (start, end, days) => `${start}〜${end}（${String(days)}日間）`,
  ganttMilestone: (date) => `${date}（マイルストーン）`,
  ganttProgress: (share) => `進み具合 ${share}`,
  ganttRow: (task, details) => [task, ...details].join('、'),
  ganttToday: '今日',
  carousel: 'カルーセル',
  slide: 'スライド',
  slideNumber: (n) => `${n}枚目のスライド`,
  slidePicker: 'スライドを選ぶ',
  startRotation: 'スライドの自動再生を始める',
  stopRotation: 'スライドの自動再生を止める',
  message: 'メッセージ',
  send: '送信',
  stop: '止める',
  sending: '送信中',
  sendFailed: '送信できませんでした',
  retry: '再送',
  read: '既読',
  edited: '編集済み',
  yesterday: '昨日',
  newMessages: (count) => `新しいメッセージ ${count}件`,
  unread: 'ここから新着',
  loadOlder: '前のメッセージを読み込む',
  typing: (names) =>
    names.length === 1 ? `${names[0] ?? ''}さんが入力中` : names.length === 2 ? `${names[0] ?? ''}さんと${names[1] ?? ''}さんが入力中` : `${names.length}人が入力中`,
  sendHint: (mode) => (mode === 'enter' ? 'Enter で送信、Shift+Enter で改行' : 'Ctrl+Enter（Mac は ⌘+Enter）で送信、Enter で改行'),
  suggestions: '質問の例',
  chatOpen: 'チャットを開く',
  chatClose: 'チャットを閉じる',
  chatUnread: (count) => `未読 ${count}件`,
  chatExpand: '右側に広げる',
  chatCollapse: '小さくする',
  chatDismissGreeting: 'あいさつを閉じる',
  postalCode: '郵便番号',
  prefecture: '都道府県',
  addressCity: '市区町村',
  addressLine1: '町名・番地',
  addressLine2: '建物名・部屋番号',
  addressSearching: '住所を探しています…',
  addressFilled: (address) => `${address} を入力しました。続けて番地を入力してください。`,
  addressNotFound: 'この郵便番号の住所は見つかりませんでした。住所を入力してください。',
  addressLookupFailed: '住所を自動で入力できませんでした。住所を入力してください。',
  addressCandidates: 'この郵便番号には住所が複数あります。選んでください。',
  familyName: '姓',
  givenName: '名',
  nameKana: (part, script) => (script === 'hiragana' ? (part === 'family' ? 'せい' : 'めい') : part === 'family' ? 'セイ' : 'メイ'),
  birthYear: '年',
  birthMonth: '月',
  birthDay: '日',
  withEra: (year, era) => `${year}（${era}）`,
  age: (years) => `満 ${years} 歳`,
  emailSuggestion: (email) => `もしかして ${email} ですか？`,
  emailSuggestionApply: 'これに直す',
  emailCarrierNotice: (sender) =>
    sender
      ? `携帯会社のメールは、迷惑メールの設定で届かないことがあります。「${sender}」からのメールを受け取れるようにしてください。`
      : '携帯会社のメールは、迷惑メールの設定で届かないことがあります。受け取りの設定を確かめてください。',
  bank: '金融機関',
  bankBranch: '支店',
  accountType: '預金種目',
  accountTypeName: (type) => ({ ordinary: '普通', checking: '当座', savings: '貯蓄' })[type],
  accountNumber: '口座番号',
  accountHolder: '口座名義（カナ）',
  yuchoSymbol: '記号',
  yuchoNumber: '番号',
  yuchoTransfer: (branch, type, number) => `振込用の店名・口座番号: ${branch}・${type}・${number}`,
  paneSize: (px) => `${px} ピクセル`,
  paneCollapsed: 'たたんでいます',
  reorderItem: (name) => `「${name}」を並べ替える`,
  moveBackward: '1 つ前へ移す',
  moveForward: '1 つ後ろへ移す',
  moveToStart: '先頭へ移す',
  moveToEnd: '末尾へ移す',
  moveToGroup: (group) => `「${group}」へ移す`,
  itemMoved: (name, position, total) => `「${name}」を ${total} 個のうち ${position} 番目へ移しました`,
  itemMovedToGroup: (name, group, position, total) => `「${name}」を「${group}」の ${total} 個のうち ${position} 番目へ移しました`,
  schedulerToolbar: '期間と表示',
  schedulerView: '表示',
  schedulerViewName: (view) => ({ month: '月', week: '週', day: '日', agenda: '一覧' })[view],
  schedulerPrevious: (view) => ({ month: '前の月', week: '前の週', day: '前の日', agenda: '前の月' })[view],
  schedulerNext: (view) => ({ month: '次の月', week: '次の週', day: '次の日', agenda: '次の月' })[view],
  allDay: '終日',
  schedulerSlots: '時間帯',
  schedulerEventCount: (count) => `予定 ${String(count)} 件`,
  schedulerEmpty: 'この期間に予定はありません',
  schedulerRange: (start, end) => `${start}〜${end}`,
  schedulerChanged: (title, when) => `「${title}」を ${when} に変えました`,
  schedulerMoveHint: 'Alt と矢印キーで動かせます。Shift を足すと長さが変わります',
  fileName: '名前',
  fileType: '種類',
  fileModified: '更新日時',
  fileSize: 'サイズ',
  folder: 'フォルダ',
  fileActions: (name) => `${name} の操作`,
  uploads: 'アップロード',
  uploadSummary: (done, total, failed) => `${String(total)} 件中 ${String(done)} 件が完了${failed > 0 ? `、${String(failed)} 件が失敗` : ''}`,
  uploadStatus: (status) => ({ queued: '待機中', uploading: 'アップロード中', done: '完了', error: '失敗' })[status],
  uploadCancel: (name) => `${name} のアップロードをやめる`,
  uploadRetry: (name) => `${name} をもう一度アップロード`,
  time: '時刻',
  editValue: (label, value) => `${label}「${value}」を編集`,
  save: '保存',
  notSet: '未設定',
  saveFailed: '保存できませんでした',
  cardNumber: 'カード番号',
  cardExpiry: '有効期限',
  cardExpiryPlaceholder: '月/年',
  cardCode: 'セキュリティコード',
  cardCodeHelp: (digits) => (digits === 4 ? 'カードの表面にある 4 桁の数字' : 'カードの裏面にある 3 桁の数字'),
  cardName: 'カードの名義',
  cardBrand: (name) => `${name} のカード`,
  richTextToolbar: '書式',
  richTextGroupText: '文字の書式',
  richTextGroupBlock: '段落の書式',
  richTextGroupHistory: '取り消しとやり直し',
  richTextBold: '太字',
  richTextItalic: '斜体',
  richTextUnderline: '下線',
  richTextStrike: '取り消し線',
  richTextHeading: '見出し',
  richTextSubheading: '小見出し',
  richTextBulletList: '箇条書き',
  richTextNumberList: '番号つきの箇条書き',
  richTextQuote: '引用',
  richTextCodeBlock: 'コード',
  richTextLink: 'リンク',
  richTextUndo: '元に戻す',
  richTextRedo: 'やり直す',
  richTextLinkUrl: 'リンク先',
  richTextLinkApply: '適用',
  richTextLinkRemove: 'リンクを外す',
  richTextLinkInvalid: 'http・https・mailto・tel のリンク先を入れてください',
  mediaPlay: '再生',
  mediaPause: '一時停止',
  mediaSeek: '再生位置',
  mediaTime: (hours, minutes, seconds) =>
    `${hours > 0 ? `${String(hours)} 時間 ` : ''}${hours > 0 || minutes > 0 ? `${String(minutes)} 分 ` : ''}${String(seconds)} 秒`,
  mediaPosition: (elapsed, total) => `${total}のうち ${elapsed}`,
  mediaMute: 'ミュート',
  mediaVolume: '音量',
  mediaSpeed: (rate) => `再生速度（${rate}）`,
  mediaRate: (rate) => `${String(rate)}×`,
  mediaCaptions: '字幕',
  mediaCaptionsOff: 'オフ',
  mediaFullscreen: '全画面',
  mediaError: '再生できませんでした',
  zoomView: '表示範囲',
  zoomIn: '拡大',
  zoomOut: '縮小',
  zoomReset: '全体を表示',
  zoomLevel: (percent) => `拡大率 ${String(percent)}%`,
  compareBefore: '前',
  compareAfter: '後',
  comparePosition: '仕切りの位置',
  compareValue: (before, after, percent) => `${before} ${String(percent)}%・${after} ${String(100 - percent)}%`,
  priceNow: '現在の価格',
  priceWas: '通常価格',
  ratingOf: (value, max, count) => `${String(max)}段階中${value}${count === undefined ? '' : `（${count.toLocaleString('ja-JP')}件の評価）`}`,
  tableOfContents: 'このページの内容',
  readingTime: (minutes) => `${String(minutes)}分で読めます`,
  like: 'いいね',
  repost: 'リポスト',
  bookmark: 'ブックマーク',
  reply: '返信',
  moreActionsFor: (name) => `その他の操作: ${name}`,
  replyTo: (name) => `${name}さんへの返信`,
  sendReply: '返信する',
  replyCount: (count) => `返信 ${String(count)}件`,
  moreReplies: (count) => `ほかの返信を表示（${String(count)}件）`,
  deletedComment: 'このコメントは削除されました',
  replySent: '返信を送信しました',
  helpfulQuestion: 'このページは役に立ちましたか？',
  helpfulYes: 'はい',
  helpfulNo: 'いいえ',
  helpfulThanks: 'ご回答ありがとうございます',
  helpfulCommentYes: 'よかった点があれば、教えてください',
  helpfulCommentNo: '足りなかった点や、分かりにくかった点を教えてください',
  helpfulSent: 'ご意見を送信しました。ありがとうございます',
  npsQuestion: 'この製品を、友人や同僚に勧める可能性はどのくらいありますか？',
  npsLow: 'まったく勧めない',
  npsHigh: '強く勧める',
  npsRequired: '0 から 10 のどれかを選んでください',
  npsComment: 'その点数にした理由を教えてください',
  npsThanks: 'ご回答ありがとうございました',
  cropArea: '切り抜く範囲',
  cropHandle: (vertical, horizontal) => {
    const v = vertical === 'top' ? '上' : vertical === 'bottom' ? '下' : '';
    const h = horizontal === 'left' ? '左' : horizontal === 'right' ? '右' : '';
    return `${h}${v}の${v && h ? '角' : '辺'}`;
  },
  cropKeys: '矢印キーで動かす。Shift を押しながらで、大きく動かす',
  cropStatus: ({ x, y, width, height }) => `幅 ${String(width)}・高さ ${String(height)} ピクセル、左から ${String(x)}・上から ${String(y)}`,
  cropTools: '切り抜きの操作',
  rotateLeft: '左に 90 度回す',
  rotateRight: '右に 90 度回す',
  flipHorizontal: '左右に反転',
  flipVertical: '上下に反転',
  reset: 'リセット',
  cropFields: '位置と大きさ（ピクセル）',
  cropLeft: '左',
  cropTop: '上',
  cropWidth: '幅',
  cropHeight: '高さ',
  imageAdjustment: (key) => ({ brightness: '明るさ', contrast: 'コントラスト', saturation: '彩度', warmth: '色温度', tint: '色かぶり', fade: 'フェード', sepia: 'セピア' })[key],
  imageFilter: (id) => ({ none: 'なし', vivid: 'ビビッド', warm: 'ウォーム', cool: 'クール', fade: 'フェード', mono: 'モノクロ', sepia: 'セピア' })[id],
  histogramSummary: ({ shadows, midtones, highlights }) => `暗い所 ${String(shadows)}%、中間 ${String(midtones)}%、明るい所 ${String(highlights)}%`,
  layerOpacity: '不透明度',
  layerName: 'レイヤーの名前',
  layerNameRequired: '名前を入力してください。',
  layerSelect: (name) => `「${name}」を選ぶ`,
  layerShow: (name) => `「${name}」を表示する`,
  layerLock: (name) => `「${name}」をロックする`,
  maskSurface: 'マスクを塗る面',
  maskKeys: '矢印キーで動かす。Space か Enter で、塗り始める・塗り終える。Shift を押しながらで、大きく動かす',
  maskTools: 'マスクの操作',
  maskBrush: 'ブラシ',
  maskEraser: '消しゴム',
  maskSize: '太さ',
  maskClear: 'すべて消す',
  maskStatus: (strokes) => (strokes === 0 ? 'マスクは空です' : `線は ${String(strokes)} 本`),
  generations: '生成の待ち行列',
  generationSummary: (remaining, failed) =>
    remaining + failed === 0 ? 'すべて完了' : [remaining > 0 ? `残り ${String(remaining)} 件` : '', failed > 0 ? `${String(failed)} 件が失敗` : ''].filter(Boolean).join('、'),
  generationStatus: (status) => ({ queued: '待機中', running: '生成中', done: '完了', error: '失敗' })[status],
  generationCancel: (name) => `${name} の生成をやめる`,
  generationRetry: (name) => `${name} をもう一度生成`,
  waveformStart: '範囲の始め',
  waveformEnd: '範囲の終わり',
  timelineTools: 'タイムラインの操作',
  timelineSplit: '再生位置で分割',
  timelineMoveHint: 'Alt と矢印キーで動かせます。選ぶと、両端の摘みで長さを変えられます',
  timelineChanged: (title, track, range) => `「${title}」を ${track} の ${range} に変えました`,
  timelineMarkers: 'マーカー',
  timelineMarkerAdd: 'マーカーを付ける',
  timelineMarkerHint: 'Alt と左右の矢印キーで動かせます',
  timelineMarkerMoved: (title, time) => `「${title}」を ${time} に動かしました`,
  timelineMarkerAdded: (title, time) => `「${title}」を ${time} に付けました`,
  timelineRemove: 'クリップを削除',
  timelineRemoveHint: 'Delete キーで削除できます',
  timelineRemoved: (title) => `「${title}」を削除しました`,
  tourDone: '完了',
  diffSummary: (added, removed) => `${String(added)} 行を追加、${String(removed)} 行を削除`,
  diffNone: '違いはありません',
  diffShowAll: '変わらない行も表示',
  diffShowChanges: '変わった所だけ表示',
  diffSkipped: (count) => `変わらない ${String(count)} 行`,
  diffAdded: '追加',
  diffRemoved: '削除',
  diffBeforeLine: '変更前の行',
  diffAfterLine: '変更後の行',
  diffChange: '変更',
  diffContent: '内容',
  signatureSurface: '署名を書く面',
  signatureKeys: '矢印キーで動かす。Space か Enter で、書き始める・書き終える。Shift を押しながらで、大きく動かす。Esc で、書きかけの線をやめる',
  signaturePlaceholder: 'ここに署名',
  signatureClear: '書き直す',
  signatureStatus: (strokes) => (strokes === 0 ? '署名は空です' : `線は ${String(strokes)} 本`),
  countdownRemaining: (label, text) => `${label}、残り ${text}`,
  countdownDone: (label) => `${label}、時間になりました`,
  seatMapSeat: (row, seat, notes) => [`${row} 列 ${seat} 番`, ...notes].join('、'),
  seatMapAvailable: '空席',
  seatMapSelected: '選択中',
  seatMapTaken: '予約済み',
  seatMapMax: (max) => `選べるのは ${String(max)} 席までです`,
  pollVote: '投票する',
  pollRequired: '選択肢を選んでください',
  pollVotes: (count) => `${count.toLocaleString('ja-JP')} 票`,
  pollYours: 'あなたの投票',
  pollClosed: '投票は終了しました',
  transferAvailable: '選べる項目',
  transferChosen: '選んだ項目',
  transferAdd: '追加',
  transferRemove: '外す',
  transferAddAll: 'すべて追加',
  transferRemoveAll: 'すべて外す',
  transferCount: (marked, total) => (marked === 0 ? `${String(total)} 件` : `${String(total)} 件中 ${String(marked)} 件を選択中`),
  transferMoved: (count, added) => `${String(count)} 件を${added ? '追加しました' : '外しました'}`,
  transferEmpty: '項目はありません',
  mixerPan: 'パン',
  mixerPanValue: (percent) => (percent === 0 ? '中央' : `${percent < 0 ? '左' : '右'} ${String(Math.abs(percent))}%`),
  mixerSolo: 'ソロ',
  mixerLevel: 'レベル',
  levelOver: '音割れ',
  captionRow: (index) => `字幕 ${String(index)}`,
  captionStart: '開始',
  captionEnd: '終了',
  captionText: '本文',
  captionSeek: 'ここへ移動',
  captionRemove: '削除',
  captionAdd: '字幕を足す',
  captionEmpty: '字幕はまだありません',
  captionEndBeforeStart: '終了は、開始より後にしてください',
  captionOverlap: '前の字幕と重なっています',
  captionAdded: (index) => `字幕 ${String(index)} を足しました`,
  captionRemoved: (index) => `字幕 ${String(index)} を削除しました`,
};

/** 英語の、数と単位（「1 minute」「2 minutes」）。 */
const englishCount = (count: number, unit: string): string => `${String(count)} ${unit}${count === 1 ? '' : 's'}`;

export const englishLabels: GassanLabels = {
  close: 'Close',
  back: 'Back',
  previous: 'Previous',
  next: 'Next',
  body: 'Content',
  expandTitle: 'Show the full title',
  collapseTitle: 'Collapse the title',
  endOfContent: 'End of content.',
  blocked: 'This dialog cannot be closed yet. Complete the required steps first.',
  unreadReason: 'Please read to the end of the content.',
  unconsentedReason: 'Agree to the terms to continue.',
  unresolvedReason: 'This action still has conditions that are not met.',
  loading: 'Working',
  cancel: 'Cancel',
  ok: 'OK',
  required: 'Required',
  optional: 'Optional',
  step: (current, total) => `Step ${current} of ${total}`,
  galleryPosition: (current, total) => `Item ${current} of ${total}`,
  chartData: 'Show data',
  sheetHandle: 'Resize the sheet',
  detent: (token) => ({ peek: 'small', half: 'medium', full: 'large' })[token],
  detentChanged: (name) => `Sheet height: ${name}`,
  locale: 'en-US',
  choose: 'Choose…',
  noResults: 'No matches',
  clear: 'Clear',
  showPassword: 'Show password',
  increment: 'Increase',
  decrement: 'Decrease',
  rangeStart: 'Minimum',
  rangeEnd: 'Maximum',
  rating: (value, max) => `${value} of ${max}`,
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  dropFiles: 'Drop files here',
  chooseFiles: 'Choose files',
  removeFile: (name) => `Remove ${name}`,
  holidays: null,
  today: 'Today',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  previousYears: 'Previous 12 years',
  nextYears: 'Next 12 years',
  chooseMonth: (current) => `${current}, choose a month`,
  chooseYear: (current) => `${current}, choose a year`,
  startDate: 'Start date',
  endDate: 'End date',
  pickStart: 'Choose a start date',
  pickEnd: 'Choose an end date',
  chooseRange: 'Choose dates…',
  marked: 'Has events',
  rangePreset: (key) =>
    ({
      today: 'Today',
      yesterday: 'Yesterday',
      last7: 'Last 7 days',
      last30: 'Last 30 days',
      thisMonth: 'This month',
      lastMonth: 'Last month',
    })[key],
  hour: 'Hour',
  minute: 'Minute',
  dayPeriod: 'AM/PM',
  now: 'Now',
  chooseTime: 'Choose a time',
  chooseColor: 'Choose a color',
  saturationBrightness: 'Saturation and brightness',
  twoDimensionalSlider: '2D slider',
  saturationBrightnessValue: (saturation, brightness) => `Saturation ${String(saturation)}%, brightness ${String(brightness)}%`,
  hue: 'Hue',
  hueValue: (degrees) => `${String(degrees)} degrees`,
  hexColor: 'Hex color code',
  swatches: 'Swatches',
  notifications: 'Notifications',
  closeNotification: 'Dismiss notification',
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Could not copy',
  code: 'Code',
  codeOf: (title) => `Code for ${title}`,
  copyCode: 'Copy code',
  notificationsUnread: (count) => `Notifications, ${count} unread`,
  markAllRead: 'Mark all as read',
  noNotifications: 'No new notifications',
  unreadMark: 'Unread',
  checklistProgress: (done, total) => `${done} of ${total} done`,
  checklistDone: 'Done',
  checklistTodo: 'Not done',
  moreCount: (count) => `${String(count)} more`,
  breadcrumbs: 'Breadcrumb',
  pagination: 'Pagination',
  previousPage: 'Previous page',
  nextPage: 'Next page',
  pageNumber: (page) => `Page ${String(page)}`,
  stepStatus: (state) => ({ complete: 'Completed', current: 'Current', upcoming: 'Not started' })[state],
  removeTag: (tag) => `Remove ${tag}`,
  tagAdded: (tag) => `Added ${tag}`,
  tagRemoved: (tag) => `Removed ${tag}`,
  passwordStrength: (score) => (['Too weak', 'Weak', 'Fair', 'Strong', 'Very strong'] as const)[score],
  passwordLength: (min) => `At least ${String(min)} characters`,
  passwordNumber: 'Contains a number',
  passwordSymbol: 'Contains a symbol',
  passwordCase: 'Contains upper and lower case letters',
  ruleMet: 'met',
  ruleUnmet: 'not met yet',
  selectAll: 'Select all',
  selectRows: 'Select',
  selectedCount: (count) => (count === 0 ? 'Selection cleared' : `${String(count)} selected`),
  clearSelection: 'Clear selection',
  sortedBy: (column, direction) => `Sorted by ${column}, ${direction}`,
  rowActions: 'Actions',
  emptyTable: 'Nothing to show',
  commandPalette: 'Command palette',
  commandPlaceholder: 'Search commands',
  commandResults: (count) => (count === 0 ? 'No matches' : count === 1 ? '1 result' : `${String(count)} results`),
  commandMove: 'Move',
  commandSelect: 'Select',
  chart: 'chart',
  legend: 'Legend',
  chartCategory: 'Item',
  chartValue: 'Value',
  chartShare: 'Share',
  chartTable: (name) => `Data for ${name}`,
  total: 'Total',
  noValue: 'none',
  noData: 'No data',
  chartPoint: (x, entries) => `${x}: ${entries.map(([name, value]) => `${name} ${value}`).join(', ')}`,
  sparkline: ({ min, max, last }) => `min ${min}, max ${max}, latest ${last}`,
  chartGroup: (item, group) => `${item} (${group})`,
  heatmapCell: (row, column) => `${row}, ${column}`,
  heatmapLess: 'Less',
  heatmapMore: 'More',
  waterfallIncrease: 'Increase',
  waterfallDecrease: 'Decrease',
  waterfallChange: 'Change',
  waterfallRunning: 'Running total',
  paretoCumulative: 'Cumulative share',
  paretoVital: (count, share) => (count === 1 ? `The top item makes up ${share} of the total` : `The top ${String(count)} items make up ${share} of the total`),
  funnelOfFirst: (share) => `${share} of the first step`,
  funnelFromPrevious: (share) => `${share} from the previous step`,
  fishbone: 'cause-and-effect diagram',
  fishboneEffect: 'Effect',
  fishboneCauses: 'Causes',
  gantt: 'Gantt chart',
  ganttTask: 'Task',
  ganttPeriod: (start, end, days) => `${start} – ${end} (${days === 1 ? '1 day' : `${String(days)} days`})`,
  ganttMilestone: (date) => `${date} (milestone)`,
  ganttProgress: (share) => `${share} done`,
  ganttRow: (task, details) => [task, ...details].join(', '),
  ganttToday: 'Today',
  carousel: 'carousel',
  slide: 'slide',
  slideNumber: (n) => `Slide ${n}`,
  slidePicker: 'Choose a slide',
  startRotation: 'Start automatic slide show',
  stopRotation: 'Stop automatic slide show',
  message: 'Message',
  send: 'Send',
  stop: 'Stop',
  sending: 'Sending',
  sendFailed: 'Not sent',
  retry: 'Retry',
  read: 'Read',
  edited: 'edited',
  yesterday: 'Yesterday',
  newMessages: (count) => `${count} new ${count === 1 ? 'message' : 'messages'}`,
  unread: 'New messages',
  loadOlder: 'Load earlier messages',
  typing: (names) =>
    names.length === 1 ? `${names[0] ?? ''} is typing` : names.length === 2 ? `${names[0] ?? ''} and ${names[1] ?? ''} are typing` : `${names.length} people are typing`,
  sendHint: (mode) => (mode === 'enter' ? 'Enter to send, Shift+Enter for a new line' : 'Ctrl+Enter (⌘+Enter on Mac) to send, Enter for a new line'),
  suggestions: 'Suggestions',
  chatOpen: 'Open chat',
  chatClose: 'Close chat',
  chatUnread: (count) => `${count} unread`,
  chatExpand: 'Expand to the side',
  chatCollapse: 'Make smaller',
  chatDismissGreeting: 'Dismiss greeting',
  postalCode: 'Postal code',
  prefecture: 'Prefecture',
  addressCity: 'City',
  addressLine1: 'Street address',
  addressLine2: 'Building and room',
  addressSearching: 'Looking up the address…',
  addressFilled: (address) => `Filled in ${address}. Continue with the street address.`,
  addressNotFound: 'No address found for this postal code. Please enter your address.',
  addressLookupFailed: "Couldn't fill in the address automatically. Please enter your address.",
  addressCandidates: 'This postal code covers several areas. Choose one.',
  familyName: 'Family name',
  givenName: 'Given name',
  nameKana: (part) => (part === 'family' ? 'Family name (kana)' : 'Given name (kana)'),
  birthYear: 'Year',
  birthMonth: 'Month',
  birthDay: 'Day',
  withEra: (year, era) => `${year} (${era})`,
  age: (years) => `Age ${years}`,
  emailSuggestion: (email) => `Did you mean ${email}?`,
  emailSuggestionApply: 'Use this',
  emailCarrierNotice: (sender) =>
    sender
      ? `Mobile carrier mailboxes may block our email as spam. Please allow mail from ${sender}.`
      : 'Mobile carrier mailboxes may block our email as spam. Please check your filter settings.',
  bank: 'Bank',
  bankBranch: 'Branch',
  accountType: 'Account type',
  accountTypeName: (type) => ({ ordinary: 'Ordinary', checking: 'Checking', savings: 'Savings' })[type],
  accountNumber: 'Account number',
  accountHolder: 'Account holder (kana)',
  yuchoSymbol: 'Symbol',
  yuchoNumber: 'Number',
  yuchoTransfer: (branch, type, number) => `For transfers: branch ${branch}, ${type}, account ${number}`,
  paneSize: (px) => `${px} pixels`,
  paneCollapsed: 'Collapsed',
  reorderItem: (name) => `Reorder ${name}`,
  moveBackward: 'Move back one',
  moveForward: 'Move forward one',
  moveToStart: 'Move to the start',
  moveToEnd: 'Move to the end',
  moveToGroup: (group) => `Move to ${group}`,
  itemMoved: (name, position, total) => `Moved ${name} to position ${position} of ${total}`,
  itemMovedToGroup: (name, group, position, total) => `Moved ${name} to ${group}, position ${position} of ${total}`,
  schedulerToolbar: 'Period and view',
  schedulerView: 'View',
  schedulerViewName: (view) => ({ month: 'Month', week: 'Week', day: 'Day', agenda: 'Agenda' })[view],
  schedulerPrevious: (view) => ({ month: 'Previous month', week: 'Previous week', day: 'Previous day', agenda: 'Previous month' })[view],
  schedulerNext: (view) => ({ month: 'Next month', week: 'Next week', day: 'Next day', agenda: 'Next month' })[view],
  allDay: 'All day',
  schedulerSlots: 'Time slots',
  schedulerEventCount: (count) => (count === 1 ? '1 event' : `${String(count)} events`),
  schedulerEmpty: 'No events in this period',
  schedulerRange: (start, end) => `${start} – ${end}`,
  schedulerChanged: (title, when) => `Changed ${title} to ${when}`,
  schedulerMoveHint: 'Use Alt and the arrow keys to move. Add Shift to change the length.',
  fileName: 'Name',
  fileType: 'Type',
  fileModified: 'Modified',
  fileSize: 'Size',
  folder: 'Folder',
  fileActions: (name) => `Actions for ${name}`,
  uploads: 'Uploads',
  uploadSummary: (done, total, failed) => `${String(done)} of ${String(total)} uploaded${failed > 0 ? `, ${String(failed)} failed` : ''}`,
  uploadStatus: (status) => ({ queued: 'Waiting', uploading: 'Uploading', done: 'Done', error: 'Failed' })[status],
  uploadCancel: (name) => `Cancel upload of ${name}`,
  uploadRetry: (name) => `Retry upload of ${name}`,
  time: 'Time',
  editValue: (label, value) => `Edit ${label}: ${value}`,
  save: 'Save',
  notSet: 'Not set',
  saveFailed: "Couldn't save",
  cardNumber: 'Card number',
  cardExpiry: 'Expiry date',
  cardExpiryPlaceholder: 'MM/YY',
  cardCode: 'Security code',
  cardCodeHelp: (digits) => (digits === 4 ? 'The 4 digits on the front of the card' : 'The 3 digits on the back of the card'),
  cardName: 'Name on card',
  cardBrand: (name) => `${name} card`,
  richTextToolbar: 'Formatting',
  richTextGroupText: 'Text formatting',
  richTextGroupBlock: 'Paragraph formatting',
  richTextGroupHistory: 'Undo and redo',
  richTextBold: 'Bold',
  richTextItalic: 'Italic',
  richTextUnderline: 'Underline',
  richTextStrike: 'Strikethrough',
  richTextHeading: 'Heading',
  richTextSubheading: 'Subheading',
  richTextBulletList: 'Bulleted list',
  richTextNumberList: 'Numbered list',
  richTextQuote: 'Quote',
  richTextCodeBlock: 'Code block',
  richTextLink: 'Link',
  richTextUndo: 'Undo',
  richTextRedo: 'Redo',
  richTextLinkUrl: 'Link address',
  richTextLinkApply: 'Apply',
  richTextLinkRemove: 'Remove link',
  richTextLinkInvalid: 'Enter an http, https, mailto, or tel address',
  mediaPlay: 'Play',
  mediaPause: 'Pause',
  mediaSeek: 'Seek',
  mediaTime: (hours, minutes, seconds) =>
    [hours > 0 ? englishCount(hours, 'hour') : '', hours > 0 || minutes > 0 ? englishCount(minutes, 'minute') : '', englishCount(seconds, 'second')]
      .filter((part) => part !== '')
      .join(' '),
  mediaPosition: (elapsed, total) => `${elapsed} of ${total}`,
  mediaMute: 'Mute',
  mediaVolume: 'Volume',
  mediaSpeed: (rate) => `Playback speed (${rate})`,
  mediaRate: (rate) => `${String(rate)}×`,
  mediaCaptions: 'Captions',
  mediaCaptionsOff: 'Off',
  mediaFullscreen: 'Full screen',
  mediaError: 'This media could not be played',
  zoomView: 'Image view',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  zoomReset: 'Fit to view',
  zoomLevel: (percent) => `Zoom ${String(percent)}%`,
  compareBefore: 'Before',
  compareAfter: 'After',
  comparePosition: 'Divider position',
  compareValue: (before, after, percent) => `${before} ${String(percent)}%, ${after} ${String(100 - percent)}%`,
  priceNow: 'Current price',
  priceWas: 'Regular price',
  ratingOf: (value, max, count) => `${value} out of ${String(max)}${count === undefined ? '' : ` (${count.toLocaleString('en-US')} ${count === 1 ? 'rating' : 'ratings'})`}`,
  tableOfContents: 'On this page',
  readingTime: (minutes) => `${String(minutes)} min read`,
  like: 'Like',
  repost: 'Repost',
  bookmark: 'Bookmark',
  reply: 'Reply',
  moreActionsFor: (name) => `More actions: ${name}`,
  replyTo: (name) => `Reply to ${name}`,
  sendReply: 'Reply',
  replyCount: (count) => (count === 1 ? '1 reply' : `${String(count)} replies`),
  moreReplies: (count) => (count === 1 ? 'Show 1 more reply' : `Show ${String(count)} more replies`),
  deletedComment: 'This comment was deleted',
  replySent: 'Reply sent',
  helpfulQuestion: 'Was this page helpful?',
  helpfulYes: 'Yes',
  helpfulNo: 'No',
  helpfulThanks: 'Thanks for your answer',
  helpfulCommentYes: 'Tell us what worked well',
  helpfulCommentNo: 'Tell us what was missing or unclear',
  helpfulSent: 'Your feedback was sent. Thank you',
  npsQuestion: 'How likely are you to recommend this product to a friend or colleague?',
  npsLow: 'Not at all likely',
  npsHigh: 'Extremely likely',
  npsRequired: 'Choose a score from 0 to 10',
  npsComment: 'Tell us why you chose that score',
  npsThanks: 'Thank you for your answer',
  cropArea: 'Crop area',
  cropHandle: (vertical, horizontal) => {
    const words = [vertical, horizontal].filter(Boolean).join(' ');
    return `${words.charAt(0).toUpperCase()}${words.slice(1)} ${vertical && horizontal ? 'corner' : 'edge'}`;
  },
  cropKeys: 'Use the arrow keys to move. Hold Shift to move further',
  cropStatus: ({ x, y, width, height }) => `${String(width)} by ${String(height)} pixels, ${String(x)} from the left, ${String(y)} from the top`,
  cropTools: 'Crop tools',
  rotateLeft: 'Rotate left 90 degrees',
  rotateRight: 'Rotate right 90 degrees',
  flipHorizontal: 'Flip horizontally',
  flipVertical: 'Flip vertically',
  reset: 'Reset',
  cropFields: 'Position and size (pixels)',
  cropLeft: 'Left',
  cropTop: 'Top',
  cropWidth: 'Width',
  cropHeight: 'Height',
  imageAdjustment: (key) => ({ brightness: 'Brightness', contrast: 'Contrast', saturation: 'Saturation', warmth: 'Warmth', tint: 'Tint', fade: 'Fade', sepia: 'Sepia' })[key],
  imageFilter: (id) => ({ none: 'None', vivid: 'Vivid', warm: 'Warm', cool: 'Cool', fade: 'Fade', mono: 'Mono', sepia: 'Sepia' })[id],
  histogramSummary: ({ shadows, midtones, highlights }) => `Shadows ${String(shadows)}%, midtones ${String(midtones)}%, highlights ${String(highlights)}%`,
  layerOpacity: 'Opacity',
  layerName: 'Layer name',
  layerNameRequired: 'Enter a name.',
  layerSelect: (name) => `Select “${name}”`,
  layerShow: (name) => `Show “${name}”`,
  layerLock: (name) => `Lock “${name}”`,
  maskSurface: 'Mask painting surface',
  maskKeys: 'Use the arrow keys to move. Press Space or Enter to start or stop painting. Hold Shift to move further',
  maskTools: 'Mask tools',
  maskBrush: 'Brush',
  maskEraser: 'Eraser',
  maskSize: 'Size',
  maskClear: 'Clear all',
  maskStatus: (strokes) => (strokes === 0 ? 'The mask is empty' : strokes === 1 ? '1 stroke' : `${String(strokes)} strokes`),
  generations: 'Generation queue',
  generationSummary: (remaining, failed) =>
    remaining + failed === 0 ? 'All done' : [remaining > 0 ? `${String(remaining)} remaining` : '', failed > 0 ? `${String(failed)} failed` : ''].filter(Boolean).join(', '),
  generationStatus: (status) => ({ queued: 'Waiting', running: 'Generating', done: 'Done', error: 'Failed' })[status],
  generationCancel: (name) => `Cancel generation of ${name}`,
  generationRetry: (name) => `Retry generation of ${name}`,
  waveformStart: 'Selection start',
  waveformEnd: 'Selection end',
  timelineTools: 'Timeline tools',
  timelineSplit: 'Split at playhead',
  timelineMoveHint: 'Use Alt and the arrow keys to move. Select it to change its length with the handles at both ends.',
  timelineChanged: (title, track, range) => `Changed ${title} to ${range} on ${track}`,
  timelineMarkers: 'Markers',
  timelineMarkerAdd: 'Add marker',
  timelineMarkerHint: 'Use Alt and the left and right arrow keys to move.',
  timelineMarkerMoved: (title, time) => `Moved ${title} to ${time}`,
  timelineMarkerAdded: (title, time) => `Added ${title} at ${time}`,
  timelineRemove: 'Delete clip',
  timelineRemoveHint: 'Press Delete to remove it.',
  timelineRemoved: (title) => `Deleted ${title}`,
  tourDone: 'Done',
  diffSummary: (added, removed) => `${String(added)} ${added === 1 ? 'line' : 'lines'} added, ${String(removed)} removed`,
  diffNone: 'No differences',
  diffShowAll: 'Show unchanged lines',
  diffShowChanges: 'Show changes only',
  diffSkipped: (count) => `${String(count)} unchanged ${count === 1 ? 'line' : 'lines'}`,
  diffAdded: 'Added',
  diffRemoved: 'Removed',
  diffBeforeLine: 'Old line',
  diffAfterLine: 'New line',
  diffChange: 'Change',
  diffContent: 'Content',
  signatureSurface: 'Signature drawing surface',
  signatureKeys: 'Use the arrow keys to move. Press Space or Enter to start or stop a line. Hold Shift to move further. Press Escape to discard the line in progress',
  signaturePlaceholder: 'Sign here',
  signatureClear: 'Clear',
  signatureStatus: (strokes) => (strokes === 0 ? 'The signature is empty' : strokes === 1 ? '1 stroke' : `${String(strokes)} strokes`),
  countdownRemaining: (label, text) => `${label}: ${text} left`,
  countdownDone: (label) => `${label}: time is up`,
  seatMapSeat: (row, seat, notes) => [`Row ${row}, seat ${seat}`, ...notes].join(', '),
  seatMapAvailable: 'Available',
  seatMapSelected: 'Selected',
  seatMapTaken: 'Taken',
  seatMapMax: (max) => `You can select up to ${String(max)} seats`,
  pollVote: 'Vote',
  pollRequired: 'Choose an option',
  pollVotes: (count) => (count === 1 ? '1 vote' : `${count.toLocaleString('en-US')} votes`),
  pollYours: 'Your vote',
  pollClosed: 'Voting has closed',
  transferAvailable: 'Available',
  transferChosen: 'Chosen',
  transferAdd: 'Add',
  transferRemove: 'Remove',
  transferAddAll: 'Add all',
  transferRemoveAll: 'Remove all',
  transferCount: (marked, total) => (marked === 0 ? englishCount(total, 'item') : `${String(marked)} of ${String(total)} selected`),
  transferMoved: (count, added) => `${englishCount(count, 'item')} ${added ? 'added' : 'removed'}`,
  transferEmpty: 'No items',
  mixerPan: 'Pan',
  mixerPanValue: (percent) => (percent === 0 ? 'Center' : `${percent < 0 ? 'Left' : 'Right'} ${String(Math.abs(percent))}%`),
  mixerSolo: 'Solo',
  mixerLevel: 'Level',
  levelOver: 'Clipping',
  captionRow: (index) => `Caption ${String(index)}`,
  captionStart: 'Start',
  captionEnd: 'End',
  captionText: 'Text',
  captionSeek: 'Go to',
  captionRemove: 'Delete',
  captionAdd: 'Add caption',
  captionEmpty: 'No captions yet',
  captionEndBeforeStart: 'The end must be after the start',
  captionOverlap: 'Overlaps the previous caption',
  captionAdded: (index) => `Added caption ${String(index)}`,
  captionRemoved: (index) => `Deleted caption ${String(index)}`,
};

const LabelsContext = createContext<GassanLabels>(japaneseLabels);

export function useLabels(): GassanLabels {
  return useContext(LabelsContext);
}

export interface GassanProviderProps {
  labels?: Partial<GassanLabels>;
  /**
   * 日本語・中国語・韓国語の折り返し方。既定は 'phrase'（文節・語の切れ目でだけ改行する）。
   * 'browser' にするとブラウザ任せ（文字単位）に戻る。省略すると外側の Provider に従う。W-01〜W-06。
   */
  lineBreak?: LineBreakMode;
  /**
   * 動きの段（V-01）。渡すと、中身を `data-g-motion` の器（`display: contents`）で包み、その枝の
   * 動きのトークンを差し替える。モーダルとポップアップは top layer に出ても DOM の上では子孫なので、同じ段で動く。
   * 省略すると器を足さず、外側（`<html data-g-motion>` か、外側の Provider）に従う。
   */
  motion?: MotionPreset;
  /**
   * スクロールバーの出し方（U-35）。渡すと、中身を `data-g-scrollbars` の器（`display: contents`）で包み、
   * その枝の ScrollArea と部品の中のバーの既定を差し替える。部品ごとの `visibility` が勝つ。省略すると外側に従う。
   */
  scrollbars?: ScrollbarVisibility;
  children: ReactNode;
}

/**
 * 文言と、折り返し方と、動きの段を差し替える。文言は部分指定でよい。
 * どれも、省略した分は外側の Provider に従う（文言は外側の文言に重ねる）。
 * 英語の Provider の内側に lineBreak だけを指定した Provider を置いても、文言は日本語に戻らない。
 * JSX を使わないのは、このファイルを .ts のまま保つため。
 */
export function GassanProvider({ labels, lineBreak, motion, scrollbars, children }: GassanProviderProps): ReactNode {
  const outer = useContext(LabelsContext);
  const merged: GassanLabels = labels ? { ...outer, ...labels } : outer;
  const inherited = useContext(LineBreakContext);
  const provided = createElement(
    LineBreakContext.Provider,
    { value: lineBreak ?? inherited },
    createElement(LabelsContext.Provider, { value: merged }, children),
  );
  // 段とバーの出し方は器の属性から読むので、継承させるための器が要る。レイアウトには参加させない。
  return motion || scrollbars
    ? createElement('div', { 'data-g-motion': motion, 'data-g-scrollbars': scrollbars, style: { display: 'contents' } }, provided)
    : provided;
}
