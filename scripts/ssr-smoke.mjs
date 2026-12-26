/**
 * SSR スモークテスト。
 *
 *   node scripts/ssr-smoke.mjs
 *
 * ビルド済みの dist を Node 上で renderToString する。
 * Next.js App Router では、クライアントコンポーネントであっても
 * サーバー側で一度レンダーされる。レンダー本体で window / document に触れていると
 * ここで落ちる。jsdom のテストは window がある環境なので、この穴は見つけられない。
 */
import { Fragment, createElement as h } from 'react';
import { renderToString } from 'react-dom/server';

import {
  AccountChooserPage,
  Accordion,
  AddressFields,
  ApiKeysPage,
  AppShell,
  AuditLogPage,
  AuthDialog,
  CookieConsent,
  DashboardPage,
  ResourceDetailPage,
  ResourceFormPage,
  ResourceListPage,
  NotificationSettingsPage,
  SearchPage,
  ServiceStatusPage,
  EmailFirstPage,
  GuestAccountCard,
  OrderReviewPage,
  MagicLinkPage,
  PasskeyPromptPage,
  PhoneSignInPage,
  QuickSignUpPage,
  RegistrationWizardPage,
  RegistrationPresetPage,
  OccupationField,
  PurposeField,
  IdentityMethodField,
  BankAccountFields,
  BirthDateInput,
  EmailInput,
  NameFields,
  AssistantPage,
  BillingPage,
  Breadcrumbs,
  CommandPalette,
  DataTable,
  BarChart,
  BarList,
  Carousel,
  ChatComposer,
  ChatPage,
  ChatThread,
  ChatWidget,
  Checklist,
  CodeBlock,
  ColorPicker,
  ContextMenu,
  DonutChart,
  Gauge,
  LineChart,
  Sparkline,
  ScatterChart,
  Heatmap,
  ParetoChart,
  FishboneDiagram,
  GanttChart,
  ChangelogPage,
  ContactPage,
  DocumentPage,
  ErrorPage,
  FaqPage,
  GassanProvider,
  InviteAcceptPage,
  MailboxPage,
  MaintenancePage,
  MembersPage,
  Menu,
  Modal,
  ModalHost,
  NotificationCenter,
  OnboardingPage,
  PageHeader,
  PageScrollbar,
  Pagination,
  PasswordStrength,
  Phrase,
  Popover,
  PricingPage,
  ScrollArea,
  SettingsPage,
  SignInPage,
  SiteProvider,
  Steps,
  Tabs,
  TagInput,
  ToastHost,
  Tooltip,
  Tour,
  TreeView,
  Toolbar,
  ToolbarGroup,
  SplitPane,
  BottomNav,
  VirtualList,
  SortableList,
  KanbanBoard,
  Scheduler,
  FileBrowser,
  UploadList,
  FileManagerPage,
  ImportPage,
  parseCsv,
  toCsv,
  ModalMultiSelect,
  ModalDateTimePicker,
  InlineEdit,
  PaymentCardFields,
  cardBrand,
  cardCodeLength,
  formatCardNumber,
  isCardNumber,
  formatCardExpiry,
  isCardExpiry,
  RichTextEditor,
  RichTextContent,
  sanitizeRichText,
  parseRichText,
  linkHref,
  VideoPlayer,
  AudioPlayer,
  ImageZoom,
  ImageViewer,
  ImageCompare,
  Price,
  RatingStars,
  ProductCard,
  ProductGrid,
  RadioCards,
  ProductListPage,
  ProductDetailPage,
  CartPage,
  CheckoutPage,
  OrderDetailPage,
  TimeSlots,
  toICalendar,
  BookingPage,
  BookingDetailPage,
  TableOfContents,
  ArticleCard,
  ArticleGrid,
  richTextOutline,
  ArticleListPage,
  ArticlePage,
  DocsPage,
  ReactionButton,
  Post,
  CommentThread,
  FeedPage,
  PostDetailPage,
  ProfilePage,
  HeroSection,
  FeatureSection,
  TestimonialSection,
  CtaSection,
  WaitlistPage,
  ArticleFeedback,
  NpsSurvey,
  HelpCenterPage,
  TicketListPage,
  TicketDetailPage,
  ImageCropper,
  FULL_CROP,
  cropPixels,
  renderImage,
  ImageAdjustPanel,
  ImageFilterPicker,
  ImagePreview,
  ImageHistogram,
  IMAGE_FILTERS,
  NO_ADJUSTMENTS,
  imageColorMatrix,
  readImageHistogram,
  LayerPanel,
  MaskPainter,
  renderMask,
  flattenLayers,
  PhotoEditorPage,
  GenerationQueue,
  ThumbnailGrid,
  GenerationStudioPage,
  InpaintPage,
  VideoEditorPage,
  AudioEditorPage,
  QrCode,
  qrMatrix,
  DiffView,
  diffLines,
  SignaturePad,
  signatureSvg,
  Barcode,
  barcodeBars,
  Countdown,
  SeatMap,
  Poll,
  TransferList,
  Cascader,
  TwoFactorSetupPage,
  InvoicePage,
  Waveform,
  MediaTimeline,
  Mixer,
  LevelMeter,
  CaptionEditor,
  parseCaptions,
  formatCaptions,
  ERROR_STATUSES,
  englishLabels,
  japaneseTemplateLabels,
} from '../dist/index.js';

let failed = false;
const fail = (message) => {
  failed = true;
  console.error(`  FAIL  ${message}`);
};
const ok = (message) => console.log(`  ok    ${message}`);

const noop = () => {};

function buildTree(open) {
  return h(
    Fragment,
    null,
    h(
      Modal.Root,
      { open, onOpenChange: noop, kind: 'form', size: 'md', placement: 'auto' },
      h(
        Modal.Header,
        null,
        h(Modal.Controls, {
          start: h(Modal.Back, { onClick: noop }),
          center: h(Modal.Indicator, { current: 2, total: 5 }),
          end: h(Modal.Close),
        }),
        h(Modal.Title, null, 'サーバーでも描ける長めのタイトル'),
      ),
      h(
        Modal.Body,
        { readGate: 'read' },
        h(Modal.Description, null, '説明文'),
        h(Modal.Section, { title: '節' }, '中身'),
        h(Modal.Media, { src: '/example.png', alt: '例' }),
        h(Modal.Gallery, {
          label: 'ギャラリー',
          items: [
            { id: 'a', content: 'A' },
            { id: 'b', content: 'B' },
          ],
        }),
        h(Modal.Field, { label: '表示名', required: true, help: 'ヘルプ' }, (control) =>
          h('input', { ...control, type: 'text', readOnly: true }),
        ),
        h(Modal.Chips, {
          label: 'ジャンル',
          options: [{ value: 'x', label: 'X' }],
          value: [],
          onChange: noop,
        }),
        h(Modal.Switch, { checked: false, onCheckedChange: noop }, '通知'),
        // 入力部品（I-01〜I-15）。ポップアップは閉じている間は描かないので、サーバーでは起点だけが出る。
        h(Modal.Field, { label: '金額' }, (control) => h(Modal.Input, { ...control, start: '¥', end: '円' })),
        // 浮くラベル（I-24）。浮くかどうかは CSS が決めるので、サーバーでは器とプレースホルダが出ていればよい
        h(Modal.Field, { label: 'メールまたは電話番号', labelPlacement: 'floating' }, (control) =>
          h(Modal.Input, { ...control, defaultValue: 'hana@example.com' }),
        ),
        h(Modal.PasswordInput, { 'aria-label': 'パスワード' }),
        h(Modal.SearchInput, { 'aria-label': '検索' }),
        h(Modal.Textarea, { 'aria-label': 'メモ', maxLength: 140, defaultValue: 'こんにちは' }),
        h(Modal.NumberField, { 'aria-label': '人数', defaultValue: 2, min: 1, unit: '名' }),
        h(Modal.CodeInput, { 'aria-label': '確認コード', defaultValue: '12' }),
        h(
          Modal.Fieldset,
          { label: 'プラン', help: 'あとで変えられる' },
          h(Modal.Checkbox, { defaultChecked: true, description: '補足' }, '同意する'),
          h(Modal.RadioGroup, { options: [{ value: 'a', label: 'A' }], defaultValue: 'a' }),
          h(Modal.Segmented, { options: [{ value: 'a', label: 'A' }], defaultValue: 'a' }),
          h(Modal.Rating, { defaultValue: 3 }),
        ),
        h(Modal.Slider, { 'aria-label': '音量', defaultValue: 40 }),
        h(Modal.RangeSlider, { 'aria-label': '価格', defaultValue: [20, 60] }),
        h(Modal.Select, { 'aria-label': 'サイズ', options: [{ value: 'md', label: '中' }], defaultValue: 'md' }),
        h(Modal.Combobox, { 'aria-label': '国', options: [{ value: 'jp', label: '日本' }] }),
        h(Modal.DatePicker, { 'aria-label': '日付', defaultValue: '2026-10-18' }),
        h(Modal.FileDrop, { 'aria-label': '書類', accept: '.pdf' }),
        h(Modal.Table, { label: '表' }, h('table', null, h('tbody', null, h('tr', null, h('td', null, '1'))))),
        h(
          Modal.Chart,
          {
            label: '月別の売上',
            summary: '3月が最大で、以降は横ばい。',
            data: h('table', null, h('tbody', null, h('tr', null, h('td', null, '3月'), h('td', null, '120')))),
          },
          h('svg', { viewBox: '0 0 10 10', role: 'img' }, h('rect', { width: 10, height: 6 })),
        ),
        h(Modal.Alert, null, 'エラーのまとめ'),
        h(Modal.Consent, { gate: 'terms' }, '同意します'),
        h(Modal.GateStatus),
        h(Modal.Gate, { name: 'custom', satisfied: false, reason: '条件があります' }),
      ),
      h(
        Modal.Footer,
        { note: '注記' },
        h(Modal.Button, { variant: 'tertiary', 'data-probe': 'ungated' }, 'やめる'),
        h(Modal.Button, { variant: 'primary', gate: true, 'data-probe': 'gated' }, '続ける'),
      ),
    ),
    h(ModalHost),
  );
}

console.log('ssr smoke test');

let html = '';
try {
  html = renderToString(buildTree(false));
  ok('renders with open=false');
} catch (error) {
  fail(`threw with open=false: ${error.message}`);
}

try {
  renderToString(buildTree(true));
  ok('renders with open=true');
} catch (error) {
  fail(`threw with open=true: ${error.message}`);
}

try {
  renderToString(h(GassanProvider, { labels: englishLabels }, buildTree(false)));
  ok('renders inside GassanProvider (english labels)');
} catch (error) {
  fail(`threw inside GassanProvider: ${error.message}`);
}

const expectations = [
  ['<dialog', 'dialog element'],
  ['class="g-panel"', 'panel'],
  ['class="g-scrim"', 'scrim'],
  ['role="status"', 'live region'],
  ['aria-labelledby=', 'accessible name wiring'],
  ['aria-describedby=', 'description wiring'],
  ['data-placement="center"', 'placement resolved without matchMedia'],
  ['class="g-chart"', 'chart figure'],
  ['class="g-chart-visual g-scroll-viewport" aria-hidden="true"', 'chart visual hidden by default (a viewport with the custom scrollbar)'],
  ['<details class="g-chart-data">', 'chart data disclosure'],
  ['class="g-select-trigger" role="combobox"', 'select trigger'],
  ['aria-autocomplete="list"', 'combobox input'],
  ['2026年10月18日(日)', 'date formatted with Intl on the server'],
  ['autoComplete="one-time-code"', 'one-time-code input'],
  ['--g-fill-end:40%', 'slider fill'],
  ['class="g-file-input"', 'file input'],
  ['<fieldset', 'fieldset for choice groups'],
  ['data-label-placement="floating"><div class="g-float"><label class="g-label"', 'floating label wrapped with its input'],
  ['placeholder=" "', 'blank placeholder that lets CSS see an empty floating field'],
];

for (const [needle, label] of expectations) {
  if (html.includes(needle)) ok(`markup contains ${label}`);
  else fail(`markup is missing ${label} (${needle})`);
}

// ---------------------------------------------------------------------------
// ゲートの fail-closed（G-12）。
//
// 以前はここで html 全体に対して aria-disabled="true" を探していた。
// それだと Modal.Gallery の「前へ」（1 枚目なので正しく無効）に一致してしまい、
// ゲートが完全に壊れていても緑のままだった。空振りするアサーションは無いより悪い。
// data-probe で当該のボタンだけを名指しし、ゲート無しの側が巻き込まれていないことも見る。
// ---------------------------------------------------------------------------
const buttonByProbe = (markup, probe) => {
  const found = markup.match(new RegExp(`<button[^>]*data-probe="${probe}"[^>]*>`));
  return found ? found[0] : null;
};

for (const [open, label] of [[false, 'open=false'], [true, 'open=true']]) {
  const markup = renderToString(buildTree(open));
  const gated = buttonByProbe(markup, 'gated');
  const ungated = buttonByProbe(markup, 'ungated');

  if (!gated) fail(`gated button not found in markup (${label})`);
  else if (gated.includes('aria-disabled="true"') && gated.includes('data-gated=""')) {
    ok(`gated button is closed on the server (${label})`);
  } else {
    fail(`gated button was open during SSR (${label}): ${gated}`);
  }

  if (!ungated) fail(`ungated button not found in markup (${label})`);
  else if (!ungated.includes('aria-disabled') && !ungated.includes('data-gated')) {
    ok(`ungated button stays open on the server (${label})`);
  } else {
    fail(`ungated button was blocked during SSR (${label}): ${ungated}`);
  }
}

// 理由テキストはサーバーでも出ていること。aria-describedby の参照先が空だと、
// 「押せないが理由は読めない」という G-07 の失敗になる。
if (html.includes('この操作にはまだ満たしていない条件があります。')) {
  ok('server markup carries the unresolved reason text');
} else {
  fail('gated button references a reason that is not in the markup');
}

// 文言は GassanLabels を通ること。英語ラベル下で日本語が出ないことを確かめる。
const englishHtml = renderToString(
  h(GassanProvider, { labels: englishLabels }, buildTree(true)),
);
if (
  englishHtml.includes('This action still has conditions that are not met.') &&
  !englishHtml.includes('この操作にはまだ満たしていない条件があります。')
) {
  ok('unresolved reason follows GassanLabels');
} else {
  fail('unresolved reason ignored GassanLabels and fell back to Japanese');
}

// 命令的ホストはサーバーでは何も出さない。
if (!html.includes('gassan-confirm')) ok('ModalHost renders nothing on the server');

// ---------------------------------------------------------------------------
// data-* の受け渡し（D-11）を、ビルド済みの dist で確かめる。
//
// 単体テストは src/ を import するので、tsup の変換や .d.ts の出力で
// 受け渡しが壊れても気づけない。消費者が触るのは dist のほうであり、
// v0.4.0 の Playwright は data-testid でしか要素を掴めない。
// 「型は通るのに実行時に消える」という D-11 の事故を、出荷物の側で封じる。
// ---------------------------------------------------------------------------
const warnings = [];
const realWarn = console.warn;
console.warn = (...args) => {
  warnings.push(args.join(' '));
};

let passthroughHtml = '';
try {
  passthroughHtml = renderToString(
    h(
      Modal.Root,
      {
        open: false,
        onOpenChange: noop,
        'data-testid': 'root',
        // 予約名。消費者の値で内部状態が壊れないことを確認する。
        'data-kind': 'spoofed-by-consumer',
      },
      h(
        Modal.Header,
        { 'data-testid': 'header' },
        h(Modal.Title, { 'data-testid': 'title' }, 'タイトル'),
      ),
      h(Modal.Body, { 'data-testid': 'body' }, '本文'),
      h(
        Modal.Footer,
        { 'data-testid': 'footer' },
        h(Modal.Button, { variant: 'primary', 'data-testid': 'primary' }, 'OK'),
      ),
    ),
  );
} catch (error) {
  fail(`passthrough tree threw: ${error.message}`);
} finally {
  console.warn = realWarn;
}

for (const id of ['root', 'header', 'title', 'body', 'footer', 'primary']) {
  if (passthroughHtml.includes(`data-testid="${id}"`)) ok(`dist forwards data-testid on ${id}`);
  else fail(`dist dropped data-testid on ${id}`);
}

// 予約名は消費者の値で上書きされない。kind の既定は "form"。
if (
  passthroughHtml.includes('data-kind="form"') &&
  !passthroughHtml.includes('spoofed-by-consumer')
) {
  ok('dist keeps reserved data-kind (consumer value ignored)');
} else {
  fail('reserved data-kind was overwritten by the consumer value');
}

// 黙って捨てないこと自体が D-11 の要件なので、警告の有無も確認する。
if (warnings.some((line) => line.includes('data-kind'))) {
  ok('dist warns when a reserved data-* is passed');
} else {
  fail('reserved data-* was ignored without a warning');
}

// --- 日本語の文節折り返し（W-01 / W-03 / W-04）-----------------------------
// サーバーでも文節の切れ目に <wbr aria-hidden="true"> を置く。クライアントと同じ位置でなければ
// hydration がずれる。Intl.Segmenter を持つ Node（full-icu が既定）で、dist 経由で確かめる。
const phraseHtml = renderToString(h(Phrase, null, 'プロフィールを編集'));
if (phraseHtml === '<span class="g-phrase">プロフィールを<wbr aria-hidden="true"/>編集</span>') {
  ok('dist breaks Japanese at phrase boundaries on the server (<wbr aria-hidden>)');
} else {
  fail(`unexpected phrase markup on the server: ${phraseHtml}`);
}
const phraseOff = renderToString(h(GassanProvider, { lineBreak: 'browser' }, h(Phrase, null, 'プロフィールを編集')));
if (phraseOff === 'プロフィールを編集') ok('lineBreak="browser" leaves the text untouched on the server');
else fail(`lineBreak="browser" still changed the markup: ${phraseOff}`);

// カレンダー（I-16〜I-19）。祝日の計算と Intl の書式はサーバーでも同じ結果になる。
const calendarHtml = renderToString(h(Modal.Calendar, { 'aria-label': 'c', defaultValue: '2026-01-07', size: 'lg' }));
if (calendarHtml.includes('成人の日') && calendarHtml.includes('data-holiday')) ok('Calendar renders Japanese holiday names on the server');
else fail('Calendar did not render the holiday name on the server');
const rangeHtml = renderToString(h(Modal.DateRangePicker, { 'aria-label': 'r' }));
if (rangeHtml.includes('期間を選ぶ')) ok('DateRangePicker renders its placeholder on the server');
else fail('DateRangePicker did not render its placeholder on the server');
const englishCalendar = renderToString(h(GassanProvider, { labels: englishLabels }, h(Modal.Calendar, { 'aria-label': 'c', defaultValue: '2026-01-07' })));
if (!englishCalendar.includes('data-holiday')) ok('English labels show no holidays by default on the server');
else fail('English labels still marked holidays on the server');

// 時刻の選択（I-20）。時計の慣習（24 時間 / 12 時間）は言語の Intl から決まる。
const timeHtml = renderToString(h(Modal.TimePicker, { 'aria-label': 't', defaultValue: '09:05' }));
if (timeHtml.includes('09:05')) ok('TimePicker renders the 24-hour value for Japanese labels on the server');
else fail(`TimePicker did not render 09:05 on the server: ${timeHtml}`);
const englishTime = renderToString(h(GassanProvider, { labels: englishLabels }, h(Modal.TimePicker, { 'aria-label': 't', defaultValue: '21:05' })));
// ICU の版によって、時刻と AM / PM の間は普通の空白か狭い空白（U+202F）。
if (/9:05\sPM/.test(englishTime)) ok('TimePicker renders a 12-hour value for English labels on the server');
else fail(`TimePicker did not render 9:05 PM on the server: ${englishTime}`);

// トースト（N-01）。領域は popover で、置き場所（最前面の dialog か body）はクライアントでしか決まらない。
const toastHtml = renderToString(h(ToastHost));
if (toastHtml === '') ok('ToastHost renders nothing on the server (the region mounts on the client)');
else fail(`ToastHost rendered markup on the server: ${toastHtml}`);

// スクロールバー（U-35）。窓と、飾りのバーをサーバーでも描く（大きさとあふれは描いた後に JS が書く）。
// 文書のバーは body の末尾へ置くので、サーバーでは何も描かない。
const scrollHtml = renderToString(h(ScrollArea, { label: '最近の操作', orientation: 'both' }, h('p', null, '本文')));
if (/class="g-scroll"[^>]*data-orientation="both"><div class="g-scroll-viewport" role="group" aria-label="最近の操作" tabindex="0">/.test(scrollHtml) && (scrollHtml.match(/class="g-scrollbar" data-axis="[xy]" aria-hidden="true"/g) ?? []).length === 2 && !scrollHtml.includes('data-overflow')) {
  ok('ScrollArea renders the viewport and both decorative bars on the server');
} else fail(`ScrollArea markup on the server: ${scrollHtml}`);
const pageScrollHtml = renderToString(h(PageScrollbar));
if (pageScrollHtml === '') ok('PageScrollbar renders nothing on the server (the bar mounts into body on the client)');
else fail(`PageScrollbar rendered markup on the server: ${pageScrollHtml}`);

// チャットのウィジェット（E-09）。起点とあいさつは画面に固定するので body の末尾へ置き、サーバーでは何も描かない。
const widgetHtml = renderToString(h(ChatWidget, { title: 'Atlas のアシスタント', greeting: 'こんにちは' }, h(ChatThread, { label: '会話', messages: [], currentUserId: 'me' })));
if (widgetHtml === '') ok('ChatWidget renders nothing on the server (the launcher mounts into body on the client)');
else fail(`ChatWidget rendered markup on the server: ${widgetHtml}`);

// 日本の入力（I-25〜I-31）。住所・名前・生年月日・メール・口座の束は、サーバーでも欄・自動入力の名前・初めの値を描く。
const japaneseHtml = renderToString(
  h(
    Fragment,
    null,
    h(AddressFields, { label: '住所', defaultValue: { postalCode: '100-0001', prefecture: '東京都' } }),
    h(NameFields, { label: 'お名前', defaultValue: { familyName: '山田' } }),
    h(BirthDateInput, { label: '生年月日', defaultValue: '1990-01-15' }),
    h(EmailInput, { 'aria-label': 'メール', defaultValue: 'taro@docomo.ne.jp' }),
    h(BankAccountFields, {
      label: '口座',
      banks: [{ value: '9900', label: 'ゆうちょ銀行' }],
      branches: [],
      defaultValue: { bankCode: '9900', yuchoSymbol: '10180', yuchoNumber: '12345671' },
    }),
  ),
);
// 属性の名前は React の版で大小が変わる（autoComplete）ので、大小を問わずに見る。文は文節の <wbr> で区切られる
const japaneseExpected = [
  /autocomplete="postal-code"/i,
  /value="100-0001"/,
  /<option value="東京都" selected="">/,
  /autocomplete="family-name"/i,
  /value="山田"/,
  /autocomplete="bday-year"/i,
  /<option value="1990" selected="">1990年（平成2年）<\/option>/,
  /携帯会社の/,
  /〇一八（018）/,
];
const japaneseMissing = japaneseExpected.filter((pattern) => !pattern.test(japaneseHtml));
if (japaneseMissing.length === 0) ok('Japanese inputs render their fields, autocomplete tokens and initial values on the server');
else fail(`Japanese inputs on the server are missing ${japaneseMissing.join(' / ')}`);

// ページの部品の 2 段目（U-17〜U-24）と、タグ・パスワードの強さ（I-21 / I-22）。
// 起点の脇に出る部品は、閉じている間は起点だけを描く（ツールチップの文は説明として DOM に置く）。
const button = (label) => h('button', { type: 'button' }, label);
const partsHtml = renderToString(
  h(
    Fragment,
    null,
    h(Tabs, { label: 'タブ', items: [{ value: 'a', label: '概要', content: 'A' }, { value: 'b', label: '設定', content: 'B' }] }),
    h(Accordion, { items: [{ value: 'q', title: 'Q', content: 'A' }], defaultValue: ['q'] }),
    h(Tooltip, { content: '補足の文' }, button('起点')),
    h(Popover, { trigger: button('開く'), title: '窓' }, '中身'),
    h(Menu, { trigger: button('操作'), items: [{ value: 'x', label: '項目' }] }),
    h(Breadcrumbs, { items: [{ label: 'ホーム', href: '/' }, { label: '今' }] }),
    h(Pagination, { count: 10, defaultPage: 5 }),
    h(Steps, { items: [{ label: '一' }, { label: '二' }], current: 1 }),
    h(TagInput, { 'aria-label': 'タグ', defaultValue: ['営業'] }),
    h(PasswordStrength, { value: 'Abcdefg1!' }),
  ),
);
for (const [label, passed] of [
  ['Tabs renders the tablist and the selected tab on the server', partsHtml.includes('role="tablist"') && partsHtml.includes('aria-selected="true"')],
  ['Accordion renders native details (open by defaultValue) on the server', /<details[^>]*open=""/.test(partsHtml)],
  ['Tooltip renders only the description on the server (no bubble)', partsHtml.includes('>補足の文</span>') && !partsHtml.includes('g-tooltip')],
  ['Popover renders a collapsed trigger on the server', partsHtml.includes('aria-haspopup="dialog"') && partsHtml.includes('aria-expanded="false"')],
  ['Menu renders a collapsed menu button on the server', partsHtml.includes('aria-haspopup="menu"') && !partsHtml.includes('role="menu"')],
  ['Breadcrumbs marks the current page on the server', partsHtml.includes('aria-current="page"')],
  ['Pagination names each page on the server', partsHtml.includes('aria-label="5ページ目"')],
  ['Steps marks the current step on the server', partsHtml.includes('aria-current="step"')],
  ['TagInput renders named remove buttons on the server', partsHtml.includes('aria-label="営業 を取り除く"')],
  ['PasswordStrength renders the strength word on the server', partsHtml.includes('とても強い')],
]) {
  if (passed) ok(label);
  else fail(label);
}

// ページのテンプレート（P-01〜P-11）。Next.js ではページごとサーバーで描かれる。
// 残り時間（Retry-After）は初めの描画では渡した秒数ちょうどになるので、サーバーとクライアントで食い違わない。
// React は autoComplete・dateTime を書いたままの綴りで出す（HTML の属性名は大文字と小文字を区別しない）。
const site = (...pages) =>
  h(
    SiteProvider,
    {
      name: 'Atlas',
      links: { home: '/', signIn: '/login', signUp: '/signup', forgotPassword: '/forgot', terms: '/terms', privacy: '/privacy', contact: '/contact' },
      nav: [{ href: '/pricing', label: '料金' }],
    },
    ...pages,
  );
const render = (page) => renderToString(site(page));
const textOf = (markup) => markup.replace(/<[^>]+>/g, '');
const signInHtml = render(h(SignInPage, { onSubmit: noop }));
const notFoundHtml = render(h(ErrorPage, { status: 404 }));
const unavailableHtml = render(h(ErrorPage, { status: 503, retryAfter: 30 }));
// 登録された 4xx / 5xx は、どれも自分の見出しで描く（4xx / 5xx の文に落ちない）
const headingOf = (markup) => textOf(markup.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '');
const ownHeadings = ERROR_STATUSES.every((status) => headingOf(render(h(ErrorPage, { status }))) === japaneseTemplateLabels.error.titles[status]);
const maintenanceHtml = render(h(MaintenancePage, { start: '2026-10-24T02:00:00+09:00', end: '2026-10-24T04:00:00+09:00', timeZone: 'Asia/Tokyo' }));
const pricingHtml = render(
  h(PricingPage, {
    plans: [
      { id: 'free', name: 'Free', monthly: 0, features: ['3 人まで'], cta: { label: '始める', href: '/signup' } },
      { id: 'pro', name: 'Pro', monthly: 1500, features: ['無制限'], cta: { label: '選ぶ', href: '/signup' }, recommended: true },
    ],
  }),
);
const documentHtml = render(
  h(DocumentPage, {
    title: '利用規約',
    effective: '2026-04-01',
    numbering: 'article',
    sections: ['目的', '定義', '禁止事項'].map((title, index) => ({ id: `s${String(index)}`, title, content: h('p', null, '本文') })),
  }),
);
const faqHtml = render(h(FaqPage, { search: true, items: [{ id: 'q1', question: '解約できますか', answer: 'できます', category: '契約' }] }));
const contactHtml = render(h(ContactPage, { onSubmit: noop }));
const changelogHtml = render(
  h(ChangelogPage, { entries: [{ version: '1.2.0', date: '2026-10-01', title: '検索を速くしました', tags: ['improved'], content: h('p', null, '本文') }] }),
);
for (const [label, passed] of [
  ['SignInPage renders the autofill attributes on the server', /autocomplete="username"/i.test(signInHtml) && /autocomplete="current-password"/i.test(signInHtml)],
  ['ErrorPage renders the status code and the way home on the server', notFoundHtml.includes('404') && notFoundHtml.includes('href="/"')],
  ['ErrorPage starts the Retry-After countdown at the given seconds on the server', textOf(unavailableHtml).includes('30 秒後') && /<button[^>]*aria-disabled="true"/.test(unavailableHtml)],
  [`ErrorPage gives each of the ${String(ERROR_STATUSES.length)} registered 4xx / 5xx statuses its own heading on the server`, ownHeadings],
  ['MaintenancePage writes the schedule in the given time zone on the server', textOf(maintenanceHtml).includes('10月24日(土) 2:00〜4:00 (JST)')],
  ['PricingPage formats prices and marks the recommended plan on the server', pricingHtml.includes('1,500') && pricingHtml.includes('data-recommended')],
  ['DocumentPage renders the table of contents and the effective date on the server', documentHtml.includes('data-toc') && /datetime="2026-04-01"/i.test(documentHtml)],
  ['FaqPage renders the search box and the questions on the server', faqHtml.includes('type="search"') && textOf(faqHtml).includes('解約できますか')],
  ['ContactPage renders the form with autofill attributes on the server', /autocomplete="email"/i.test(contactHtml)],
  ['ChangelogPage renders the entries with their dates on the server', changelogHtml.includes('1.2.0') && /datetime="2026-10-01"/i.test(changelogHtml)],
  ['SiteLayout renders the skip link and a collapsed menu button on the server', pricingHtml.includes('g-skip') && pricingHtml.includes('aria-expanded="false"')],
]) {
  if (passed) ok(label);
  else fail(label);
}

// ログインと登録の形を変えたもの（P-21〜P-30）。窓は閉じた dialog を、ページは最初の画面（メールアドレス・番号・最初の手順）を
// 自動入力の名前つきで描く。購入の後のカードは、パスワード管理ソフトに渡す隠した username の欄を描く。
const authDialogHtml = render(h(AuthDialog, { open: false, onOpenChange: noop, onSignIn: noop, onSignUp: noop }));
const emailFirstHtml = render(h(EmailFirstPage, { onContinue: () => ({ next: 'password' }), onSignIn: noop }));
const magicLinkHtml = render(h(MagicLinkPage, { onSend: noop, onCode: noop }));
const phoneHtml = render(h(PhoneSignInPage, { onSend: noop, onVerify: noop }));
const quickHtml = render(h(QuickSignUpPage, { onSubmit: noop }));
const wizardHtml = render(h(RegistrationWizardPage, { steps: [{ id: 'profile', title: 'お客様情報', content: h('p', null, '欄') }, { id: 'job', title: 'ご職業', content: null }], onSubmit: noop }));
const passkeyHtml = render(h(PasskeyPromptPage, { onCreate: noop, onLater: noop }));
const chooserHtml = render(h(AccountChooserPage, { accounts: [{ id: 'a', name: '山田 花子', email: 'hana@example.com' }], onChoose: noop, onUseAnother: noop }));
const guestHtml = render(h(GuestAccountCard, { email: 'hana@example.com', onCreate: noop }));
for (const [label, passed] of [
  ['AuthDialog renders a closed dialog on the server', /<dialog[^>]*class="[^"]*g-auth-dialog/.test(authDialogHtml) && !/<dialog[^>]*\sopen/.test(authDialogHtml)],
  ['EmailFirstPage renders the email step with the username autofill name on the server', /autocomplete="username"/i.test(emailFirstHtml) && textOf(emailFirstHtml).includes('ログインまたは登録')],
  ['MagicLinkPage renders the email step on the server', /type="email"/.test(magicLinkHtml) && textOf(magicLinkHtml).includes('メールでログイン')],
  ['PhoneSignInPage renders a tel field with the tel autofill name on the server', /type="tel"/.test(phoneHtml) && /autocomplete="tel"/i.test(phoneHtml)],
  ['QuickSignUpPage renders the email and the consent on the server', /type="checkbox"/.test(quickHtml) && /autocomplete="email"/i.test(quickHtml)],
  ['RegistrationWizardPage renders the progress and the first step on the server', /aria-current="step"/.test(wizardHtml) && headingOf(wizardHtml) === 'お客様情報'],
  ['PasskeyPromptPage renders the benefits and both choices on the server', passkeyHtml.includes('g-auth-benefits') && textOf(passkeyHtml).includes('あとで')],
  ['AccountChooserPage renders a button per remembered account on the server', /class="g-account-choice"/.test(chooserHtml) && textOf(chooserHtml).includes('hana@example.com')],
  ['GuestAccountCard renders the hidden username for password managers on the server', /autocomplete="username"[^>]*value="hana@example.com"|value="hana@example.com"[^>]*autocomplete="username"/i.test(guestHtml)],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 業種ごとの登録（P-31）と登録の欄（I-33〜I-36）。手順の最初の画面を、自動入力の名前と根拠の説明つきで描き、
// 欄の部品は選択肢までサーバーで描く（本人確認の方法は、決めた日の分だけ）。
const presetHtml = render(h(RegistrationPresetPage, { preset: 'bank', onSubmit: noop }));
const registrationFieldsHtml = render(
  h(
    'div',
    null,
    h(OccupationField, { value: '', onValueChange: noop }),
    h(PurposeField, { kind: 'deposit', value: [], onValueChange: noop }),
    h(IdentityMethodField, { regime: 'aml', value: null, onValueChange: noop, on: new Date(2027, 3, 1) }),
  ),
);
for (const [label, passed] of [
  [
    'RegistrationPresetPage renders the first step with the family-name and tel autofill names on the server',
    /autocomplete="family-name"/i.test(presetHtml) && /autocomplete="tel"/i.test(presetHtml) && headingOf(presetHtml) === 'お客様情報',
  ],
  [
    'Registration fields render the occupation options, the purpose checkboxes and the identity methods of the day on the server',
    (registrationFieldsHtml.match(/<option /g) ?? []).length === 10 &&
      (registrationFieldsHtml.match(/type="checkbox"/g) ?? []).length === 7 &&
      registrationFieldsHtml.includes('value="icSelfie"') &&
      !registrationFieldsHtml.includes('value="imageSelfie"'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 購入と同意（P-32〜P-35）。最終確認画面は表示事項の節と確定のボタンをサーバーで描く。同意の帯は popover の属性のまま描き
// （top layer に出すのは描いた後）、2 つの選び方を同じ形で並べる。
const commerceHtml = render(
  h(
    'div',
    null,
    h(OrderReviewPage, {
      items: [{ name: 'コーヒー豆', quantity: 2, price: 1200 }],
      shippingFee: 0,
      shippingAddress: ['佐藤 花'],
      delivery: { method: '宅配便', timing: '2〜4 日' },
      payment: { method: 'カード', timing: 'ご注文のとき' },
      cancellationPolicy: '未開封なら 8 日以内に返品できます。',
      onSubmit: noop,
    }),
    h(CookieConsent, { value: null, onChange: noop }),
  ),
);
for (const [label, passed] of [
  [
    'OrderReviewPage renders the required sections, the free shipping and the place-order button on the server',
    textOf(commerceHtml).includes('返品・キャンセル') && textOf(commerceHtml).includes('無料') && textOf(commerceHtml).includes('注文を確定する'),
  ],
  [
    'CookieConsent renders the banner as a manual popover with the two choices on the server',
    /popover="manual"/.test(commerceHtml) && textOf(commerceHtml).includes('すべて許可する') && textOf(commerceHtml).includes('必要なものだけ'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// API キー・監査ログ・通知の設定（P-36〜P-38）。窓は閉じたまま描き、日時は timeZone が無ければ UTC で秒まで描く。
// 通知の表のチェックボックスは、行と列の見出しの 2 つの id を名前にして描く。
const workspaceHtml = render(
  h(
    'div',
    null,
    h(ApiKeysPage, { keys: [{ id: 'k1', name: '本番のサーバー', hint: 'sk_live_…4f2a', createdAt: '2026-09-01T00:00:00Z' }], onCreate: noop }),
    h(AuditLogPage, {
      events: [{ id: 'e1', time: '2026-10-26T00:41:05Z', actor: '佐藤 葵', action: 'メンバーを招待した' }],
      query: { text: '', action: null, range: null, page: 1 },
      onQueryChange: noop,
      total: 1,
      pageCount: 1,
    }),
    h(NotificationSettingsPage, { topics: [{ id: 'comments', label: 'コメント' }], defaultValue: { channels: { comments: ['email'] }, paused: false }, onSubmit: noop }),
  ),
);
for (const [label, passed] of [
  [
    'ApiKeysPage renders the key hint and the create button with no open dialog on the server',
    textOf(workspaceHtml).includes('sk_live_…4f2a') && textOf(workspaceHtml).includes('API キーを作る') && !/<dialog[^>]*\sopen/.test(workspaceHtml),
  ],
  [
    'AuditLogPage renders the search landmark and the time with seconds in UTC on the server',
    /role="search"/.test(workspaceHtml) && textOf(workspaceHtml).includes('日時（UTC）') && textOf(workspaceHtml).includes('2026/10/26 0:41:05'),
  ],
  [
    'NotificationSettingsPage renders each checkbox named by its row and column headers on the server',
    /aria-labelledby="[^"]+ [^"]+"/.test(workspaceHtml) && /type="checkbox"[^>]*checked/.test(workspaceHtml),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 稼働状況・検索結果（P-39・P-40）。全体の状態の文と、部分ごとに 1 つの帯（Tab で止まる升は最後の 1 つだけ）と稼働率を
// サーバーでも描く。検索結果は全角で打った言葉でも、見出しの当たる所を mark で描く。
const statusSearchHtml = render(
  h(
    'div',
    null,
    h(ServiceStatusPage, {
      layout: false,
      components: [
        {
          id: 'api',
          name: 'API',
          status: 'degraded',
          uptime: 99.98,
          days: [
            { date: '2026-10-25', status: 'partial' },
            { date: '2026-10-26', status: 'operational' },
          ],
        },
      ],
    }),
    h(SearchPage, {
      query: { text: 'ａｐｉ', facets: {}, page: 1 },
      onQueryChange: noop,
      results: [{ id: 'r1', title: 'API キーを作る', href: '/help/api-keys' }],
      total: 1,
    }),
  ),
);
const gridCells = statusSearchHtml.match(/role="gridcell"[^>]*/g) ?? [];
for (const [label, passed] of [
  [
    'ServiceStatusPage renders the overall status, one uptime grid with only the last day tabbable and the uptime on the server',
    textOf(statusSearchHtml).includes('一部のシステムで動作が遅くなっています') &&
      (statusSearchHtml.match(/role="grid"/g) ?? []).length === 1 &&
      gridCells.length === 2 &&
      gridCells.filter((cell) => /tabindex="0"/i.test(cell)).length === 1 &&
      /tabindex="0"/i.test(gridCells[1] ?? '') &&
      textOf(statusSearchHtml).includes('稼働率 99.98%'),
  ],
  [
    'SearchPage renders the search landmark and marks the query in full-width letters on the server',
    /role="search"/.test(statusSearchHtml) && /<mark[^>]*>API<\/mark>/.test(statusSearchHtml) && textOf(statusSearchHtml).includes('「ａｐｉ」の検索結果 1 件'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// ページの見出しの帯・データの表（U-25 / U-26）とアプリの枠（P-12）。
// 表はサーバーでも並べ替えた順で描く（並べ替えはクライアントの状態ではなく、初めの描画から決まる）。
const invoices = [
  { id: 'INV-2', amount: 18000 },
  { id: 'INV-1', amount: 15000 },
];
const tableHtml = renderToString(
  h(
    Fragment,
    null,
    h(PageHeader, { title: '請求', breadcrumbs: [{ label: '設定', href: '/settings' }, { label: '請求' }], actions: button('プランを変える') }),
    h(DataTable, {
      label: '請求書',
      rows: invoices,
      getRowId: (row) => row.id,
      columns: [
        { key: 'id', header: '番号', cell: (row) => row.id },
        { key: 'amount', header: '金額', cell: (row) => String(row.amount), sortValue: (row) => row.amount, align: 'end' },
      ],
      defaultSort: { key: 'amount', direction: 'ascending' },
      selectable: true,
    }),
  ),
);
const appHtml = renderToString(
  site(h(AppShell, { nav: [{ title: '設定', items: [{ label: 'メンバー', href: '/app/members' }] }], current: '/app/members', account: { name: '佐藤 葵', menu: [] } }, h('p', null, '本文'))),
);
// コマンドパレット（U-27）。開くキーは effect で付けるので、サーバーでは閉じたダイアログと検索欄だけを描く。
const paletteHtml = renderToString(h(CommandPalette, { items: [{ id: 'members', label: 'メンバー', group: 'ページ' }] }));
for (const [label, passed] of [
  ['PageHeader renders the breadcrumbs, the h1 and the actions on the server', /<nav[^>]*aria-label="パンくずリスト"/.test(tableHtml) && tableHtml.includes('<h1')],
  ['DataTable renders the sorted order and aria-sort on the server', /aria-sort="ascending"/.test(tableHtml) && tableHtml.indexOf('INV-1') < tableHtml.indexOf('INV-2')],
  ['DataTable names the row checkboxes by the row headers on the server', /aria-label="すべて選択"/.test(tableHtml) && /aria-labelledby="[^"]+-row-0"/.test(tableHtml)],
  ['AppShell renders the navigation with the current page and a closed drawer on the server', appHtml.includes('aria-current="page"') && /class="g-app-menu"[^>]*aria-expanded="false"|aria-expanded="false"[^>]*class="g-app-menu"/.test(appHtml)],
  ['CommandPalette renders a closed dialog with its combobox on the server', /<dialog[^>]*class="[^"]*g-command/.test(paletteHtml) && !/<dialog[^>]*\sopen/.test(paletteHtml) && /role="combobox"/.test(paletteHtml)],
]) {
  if (passed) ok(label);
  else fail(label);
}

// グラフ（Q-01〜Q-12）。形は大きさを測らずに決まるので、サーバーで描いた時点で線・棒・弧が最後の形で出ている。
// 器の幅は測れないので 600px とみなして目盛りの文字を間引く（ブラウザで測り直す）。
const ROWS = [
  { month: '1月', revenue: 120, cost: 80 },
  { month: '2月', revenue: 150, cost: 90 },
];
const SERIES = [
  { key: 'revenue', label: '売上' },
  { key: 'cost', label: '費用' },
];
const lineHtml = renderToString(h(LineChart, { label: '月ごとの売上', description: '2月が最大', data: ROWS, x: 'month', series: SERIES, area: true, table: true }));
const barHtml = renderToString(h(BarChart, { label: '内訳', data: ROWS, x: 'month', series: SERIES, stacked: true, layout: 'horizontal' }));
const donutHtml = renderToString(h(DonutChart, { label: 'プラン', data: [{ label: 'Pro', value: 3 }, { label: 'Free', value: 1 }] }));
const widgetsHtml = renderToString(
  h(Fragment, null, h(Sparkline, { label: '売上', data: [1, 3, 2] }), h(BarList, { label: 'ページ', data: [{ label: '/a', value: 2 }] }), h(Gauge, { label: '使用量', value: 72 })),
);
for (const [label, passed] of [
  ['LineChart renders the named group, the lines, the points and the raw-data table on the server', /role="group"[^>]*aria-roledescription="グラフ"|aria-roledescription="グラフ"[^>]*role="group"/.test(lineHtml) && /class="g-viz-line" d="M/.test(lineHtml) && /aria-label="1月: 売上 120、費用 80"/.test(lineHtml) && lineHtml.includes('<table')],
  ['BarChart renders the stacked bars at their final size on the server', /class="g-viz-bar" style="[^"]*width:/.test(barHtml) && barHtml.includes('g-viz-hlabels')],
  ['DonutChart renders the segments, the total and the legend with shares on the server', /class="g-donut-segment"/.test(donutHtml) && donutHtml.includes('75%') && donutHtml.includes('合計')],
  ['Sparkline, BarList and Gauge render their names and values on the server', /role="img" aria-label="売上: 最小 1、最大 3、最新 2"/.test(widgetsHtml) && /aria-label="ページ"/.test(widgetsHtml) && /role="meter"[^>]*aria-valuenow="72"/.test(widgetsHtml)],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 分析のグラフと図（Q-13〜Q-20）。位置と割合は計算で決まるので、サーバーで描いた時点で点・升・骨・棒が置かれている。
// ガントは today を渡して、サーバーと端末で今日の線がずれないようにする。
const analysisHtml = renderToString(
  h(
    Fragment,
    null,
    h(ScatterChart, { label: '関係', xLabel: '売上', yLabel: '利益率', series: [{ key: 'a', label: 'A', data: [{ label: 'X 社', x: 1, y: 2 }] }] }),
    h(Heatmap, { label: '利用', rows: ['月'], columns: ['9時', '10時'], values: [[1, 2]] }),
    h(ParetoChart, { label: '不良', data: [{ label: '傷', value: 8 }, { label: '欠け', value: 2 }] }),
    h(FishboneDiagram, { label: '要因', effect: '不良', categories: [{ label: '人', causes: ['経験'] }, { label: '機械', causes: ['摩耗'] }] }),
    h(GanttChart, { label: '予定', tasks: [{ label: '設計', start: '2026-10-05', end: '2026-10-09' }], today: '2026-10-07' }),
  ),
);
for (const [label, passed] of [
  ['ScatterChart renders each point with its name and values on the server', /aria-label="X 社: 売上 1、利益率 2"/.test(analysisHtml)],
  [
    'Heatmap renders a grid with row and column headers and a single tab stop on the server',
    /role="grid" aria-label="利用"/.test(analysisHtml) && /role="rowheader"/.test(analysisHtml) && (analysisHtml.match(/role="gridcell" tabindex="0"/g) ?? []).length === 1,
  ],
  ['ParetoChart writes how many top items reach 80% on the server', analysisHtml.includes('上位 1 項目で全体の 80%')],
  [
    'FishboneDiagram and GanttChart render their lists and the today line on the server',
    analysisHtml.includes('特性: ') &&
      /class="g-fishbone-bone" data-side="bottom"/.test(analysisHtml) &&
      analysisHtml.includes('設計、2026年10月5日〜2026年10月9日（5日間）') &&
      analysisHtml.includes('g-gantt-now-label'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// カルーセル（U-28 / U-29）。自動再生は、動きを減らす設定を見てから始めるので、サーバーでは止めた状態で描く
// （止めるボタンは「始める」の名前。hydration の後に送り始める）。
const carouselHtml = renderToString(
  h(Carousel, {
    label: 'お知らせ',
    autoplay: true,
    items: [
      { id: 'a', content: h('p', null, '新しいダッシュボード') },
      { id: 'b', content: h('p', null, '請求書をまとめてダウンロード') },
    ],
  }),
);
if (
  /<section[^>]*aria-roledescription="カルーセル"/.test(carouselHtml) &&
  /aria-label="スライドの自動再生を始める"/.test(carouselHtml) &&
  !/data-playing/.test(carouselHtml) &&
  /aria-roledescription="スライド"[^>]*aria-label="2件中1件目"|aria-label="2件中1件目"[^>]*aria-roledescription="スライド"/.test(carouselHtml)
) {
  ok('Carousel renders the named region, the slides and a stopped rotation control on the server');
} else {
  fail('Carousel renders the named region, the slides and a stopped rotation control on the server');
}

// 会話（E-01〜E-08）。見ている人の時間帯はサーバーでは分からないので、時刻は UTC で描く（hydration の後に描き直す）。
// タッチが主の端末かどうかも分からないので、キーの案内は描いておく（その端末では CSS で隠し、描いた後に外す）。
const chatHtml = renderToString(
  h(
    Fragment,
    null,
    h(ChatThread, {
      label: '佐藤さんとの会話',
      currentUserId: 'me',
      messages: [{ id: 'm1', author: { id: 'aoi', name: '佐藤 葵' }, content: 'こんにちは', sentAt: '2026-10-24T03:05:00Z' }],
      typing: [{ id: 'aoi', name: '佐藤 葵' }],
    }),
    h(ChatComposer, { onSend: noop }),
  ),
);
const chatText = chatHtml.replace(/<[^>]+>/g, '');
if (
  /role="log"[^>]*aria-label="佐藤さんとの会話"/.test(chatHtml) &&
  /<time[^>]*class="g-chat-time"[^>]*>3:05<\/time>/.test(chatHtml) &&
  chatText.includes('佐藤 葵さんが入力中') &&
  /<textarea[^>]*aria-describedby="[^"]+"/.test(chatHtml) &&
  chatText.includes('Enter で送信、Shift+Enter で改行')
) {
  ok('ChatThread and ChatComposer render the log, the time in UTC, the typing indicator and the key hint on the server');
} else {
  fail('ChatThread and ChatComposer render the log, the time in UTC, the typing indicator and the key hint on the server');
}

// コードの塊・ツリー・通知の一覧・はじめのチェックリスト（U-30〜U-33）。ツリーの Tab の止まり先は選んでいる項目の 1 つだけ。
// 通知の一覧は閉じた鈴だけを描き（一覧は描かない）、未読の数をボタンの名前に含める。
const appPartsHtml = renderToString(
  h(
    Fragment,
    null,
    h(CodeBlock, { title: 'curl', language: 'bash', code: 'curl https://api.example.com' }),
    h(TreeView, {
      label: 'ファイル',
      items: [
        { id: 'docs', label: 'ドキュメント', children: [{ id: 'guide', label: 'はじめに.md' }] },
        { id: 'readme', label: 'README.md' },
      ],
      defaultExpanded: ['docs'],
      defaultSelected: 'guide',
    }),
    h(NotificationCenter, { items: [{ id: 'n1', title: '請求書を発行しました', time: '2026-10-24T00:00:00Z' }] }),
    h(Checklist, {
      title: 'はじめにやること',
      items: [
        { id: 'account', title: 'アカウントを作る', done: true },
        { id: 'invite', title: 'メンバーを招待する', action: h('button', { type: 'button' }, '招待する') },
      ],
    }),
  ),
);
if (
  /<pre[^>]*class="g-codeblock-body g-scroll-viewport"[^>]*tabindex="0"[^>]*aria-label="curl のコード"/.test(appPartsHtml) &&
  /aria-label="コードをコピー"/.test(appPartsHtml) &&
  /role="tree"[^>]*aria-label="ファイル"/.test(appPartsHtml) &&
  /aria-level="2"[^>]*aria-selected="true" tabindex="0"/.test(appPartsHtml) &&
  (appPartsHtml.match(/role="treeitem"[^>]*tabindex="0"/g) ?? []).length === 1 &&
  /aria-haspopup="dialog"[^>]*aria-expanded="false"[^>]*aria-label="通知 未読 1件"/.test(appPartsHtml) &&
  !appPartsHtml.includes('g-notify-list') &&
  /role="progressbar"[^>]*aria-valuetext="1 \/ 2 完了"/.test(appPartsHtml) &&
  textOf(appPartsHtml).includes('完了 アカウントを作る')
) {
  ok('CodeBlock, TreeView, NotificationCenter and Checklist render the names, one tab stop, the closed bell with the unread count and the progress on the server');
} else {
  fail('CodeBlock, TreeView, NotificationCenter and Checklist render the names, one tab stop, the closed bell with the unread count and the progress on the server');
}

// ツアー（U-75）。サーバーでは閉じたままの dialog を描く（開くのはブラウザの showModal()）。的は測らないので、穴は無い。
const tourSteps = [
  { id: 'welcome', title: 'ようこそ', content: '使い方を紹介します。' },
  { id: 'create', target: '#create', title: 'プロジェクトを作る', content: 'ここから作れます。' },
];
const tourHtml = render(h(Tour, { open: true, onOpenChange: () => undefined, steps: tourSteps }));
const tourBody = /<dialog id="[^"]+" class="g-dialog g-tour" data-kind="flow" data-size="sm" data-scrim="strong" data-placement="center" aria-describedby="([^"]+)">/.exec(tourHtml)?.[1];
if (
  tourBody !== undefined &&
  !tourHtml.includes('<dialog open') &&
  !tourHtml.includes('g-tour-spot') &&
  // 見出しと閉じるボタンは 1 行（操作の行は使わない）
  /<header class="g-header"><h2 class="g-title"><span id="[^"]+" class="g-title-text"[^>]*><span class="g-phrase">ようこそ<\/span><\/span><\/h2><button type="button" class="g-iconbtn" data-g-control="close" aria-label="閉じる">/.test(tourHtml) &&
  tourHtml.includes(`<div id="${tourBody}" class="g-tour-content"><span class="g-phrase">使い方を<wbr aria-hidden="true"/>紹介します。</span></div>`) &&
  /<p class="g-footer-note"><span aria-hidden="true">1(?:<!-- -->)? \/ (?:<!-- -->)?2<\/span><span class="g-sr-only">.*?<\/span><\/p>/.test(tourHtml) &&
  textOf(tourHtml).includes('2ステップ中1ステップ目') &&
  // 最初の手順に「戻る」は無い
  /<div class="g-footer-actions"><button type="button" class="g-btn g-tour-next" data-variant="primary"><span class="g-btn-label"><span class="g-phrase">次へ<\/span><\/span><\/button><\/div>/.test(tourHtml)
) {
  ok('Tour renders a closed flow dialog described by the step body, the title and close button in one header row, the position in both forms and only the next button on the first step on the server');
} else {
  fail('Tour renders a closed flow dialog described by the step body, the title and close button in one header row, the position in both forms and only the next button on the first step on the server');
}

const tourLastHtml = render(h(Tour, { open: true, onOpenChange: () => undefined, steps: tourSteps, step: 1 }));
if (
  tourLastHtml.includes('<span class="g-phrase">プロジェクトを<wbr aria-hidden="true"/>作る</span>') &&
  textOf(tourLastHtml).includes('2ステップ中2ステップ目') &&
  /<div class="g-footer-actions"><button type="button" class="g-btn" data-variant="tertiary"><span class="g-btn-label"><span class="g-phrase">戻る<\/span><\/span><\/button><button type="button" class="g-btn g-tour-next" data-variant="primary"><span class="g-btn-label"><span class="g-phrase">完了<\/span><\/span><\/button><\/div>/.test(tourLastHtml) &&
  // 手順が無ければ、中身を描かない
  !render(h(Tour, { open: true, onOpenChange: () => undefined, steps: [] })).includes('g-header')
) {
  ok('Tour renders back then done on the last step, and no content without steps on the server');
} else {
  fail('Tour renders back then done on the last step, and no content without steps on the server');
}

// 右クリックのメニューと色の選択（U-34 / I-23）。右クリックのメニューはサーバーでは包んだ要素だけを描く。
// 色の選択は値を小文字の #rrggbb にそろえ、値の要素をボタンの説明に入れる（ラベルで名前を付けても値を読むため）。
const pickerHtml = renderToString(
  h(
    Fragment,
    null,
    h(ContextMenu, { label: 'ファイルの操作', items: [{ value: 'open', label: '開く' }] }, h('div', null, '見積書.pdf')),
    h(ColorPicker, { 'aria-label': '色', defaultValue: '#3346D3' }),
  ),
);
const pickerValueId = /<span id="([^"]+)" class="g-select-value g-color-value">#3346d3<\/span>/.exec(pickerHtml)?.[1];
if (
  pickerHtml.startsWith('<div>見積書.pdf</div>') &&
  !pickerHtml.includes('role="menu"') &&
  pickerValueId !== undefined &&
  pickerHtml.includes(`aria-describedby="${pickerValueId}"`)
) {
  ok('ContextMenu renders only its target, and ColorPicker renders the normalized value as the description on the server');
} else {
  fail('ContextMenu renders only its target, and ColorPicker renders the normalized value as the description on the server');
}

// 土台の部品（U-36〜U-39）。ツールバーの止まり先は描いた後に 1 つにする（サーバーでは tabindex を書かない）。
// 仕切りは大きさを px の値として持ち、長い一覧は窓の高さぶんの行だけを、全体の数と位置を付けて描く。
const foundationHtml = renderToString(
  h(
    Fragment,
    null,
    h(Toolbar, { label: '書式' }, h(ToolbarGroup, { label: '文字' }, h('button', { type: 'button' }, '太字'), h('button', { type: 'button' }, '斜体'))),
    h(SplitPane, { label: 'サイドバー', start: 'フォルダ', end: '中身', defaultSize: 240, collapsible: true, defaultCollapsed: true }),
    h(BottomNav, {
      label: 'メイン',
      current: 'inbox',
      items: [
        { id: 'home', label: 'ホーム', icon: null, href: '/' },
        { id: 'inbox', label: '受信箱', icon: null, href: '/inbox', badge: 3, badgeLabel: '未読 3件' },
      ],
    }),
    h(VirtualList, { label: 'ログ', count: 1000, itemSize: 20, height: 200, overscan: 2, renderItem: (index) => `行 ${String(index + 1)}` }),
  ),
);
if (
  /role="toolbar"[^>]*aria-label="書式"/.test(foundationHtml) &&
  /role="group"[^>]*aria-label="文字"/.test(foundationHtml) &&
  !/<button[^>]*tabindex/.test(foundationHtml) &&
  /class="g-splitter-pane g-splitter-primary"[^>]*hidden=""/.test(foundationHtml) &&
  /role="separator"[^>]*aria-label="サイドバー"[^>]*aria-orientation="vertical"[^>]*aria-valuemin="0"[^>]*aria-valuenow="0"[^>]*aria-valuetext="たたんでいます"/.test(foundationHtml) &&
  /<a href="\/inbox"[^>]*aria-current="page"/.test(foundationHtml) &&
  textOf(foundationHtml).includes('受信箱 未読 3件') &&
  /role="group"[^>]*aria-label="ログ"[^>]*tabindex="0"/.test(foundationHtml) &&
  (foundationHtml.match(/role="listitem"/g) ?? []).length === 12 &&
  /role="listitem"[^>]*aria-setsize="1000"[^>]*aria-posinset="12"/.test(foundationHtml)
) {
  ok('Toolbar, SplitPane, BottomNav and VirtualList render the names, the collapsed pane, the current screen and only the first rows on the server');
} else {
  fail('Toolbar, SplitPane, BottomNav and VirtualList render the names, the collapsed pane, the current screen and only the first rows on the server');
}

// 並べ替えられる一覧とかんばん（U-40・U-41）。つまみはメニューを閉じたまま描き、引いている間の写し（popover）は描かない。
// 読み上げの領域は空のまま先に置いておく（動かした時に足した領域は、最初の知らせを読まないことがある）。
const sortableHtml = renderToString(
  h(
    Fragment,
    null,
    h(SortableList, {
      label: '作業の順',
      items: ['設計', '実装'],
      itemKey: (item) => item,
      itemLabel: (item) => item,
      renderItem: (item, index) => `${String(index + 1)}. ${item}`,
      onReorder: noop,
    }),
    h(KanbanBoard, {
      label: '開発の板',
      columns: [
        { id: 'todo', label: '未着手', items: ['検証'] },
        { id: 'done', label: '完了', items: [] },
      ],
      itemKey: (item) => item,
      itemLabel: (item) => item,
      renderItem: (item) => item,
      onMove: noop,
    }),
  ),
);
if (
  /role="list"[^>]*aria-label="作業の順"/.test(sortableHtml) &&
  /role="group"[^>]*aria-label="開発の板"/.test(sortableHtml) &&
  (sortableHtml.match(/data-reorder-item="/g) ?? []).length === 3 &&
  (sortableHtml.match(/<button[^>]*aria-haspopup="menu"/g) ?? []).length === 3 &&
  (sortableHtml.match(/<button[^>]*aria-expanded="false"/g) ?? []).length === 3 &&
  sortableHtml.includes('aria-label="「設計」を並べ替える"') &&
  sortableHtml.includes('aria-label="「検証」を並べ替える"') &&
  textOf(sortableHtml).includes('1. 設計') &&
  textOf(sortableHtml).includes('2. 実装') &&
  /class="g-kanban-count">1</.test(sortableHtml) &&
  /class="g-kanban-count">0</.test(sortableHtml) &&
  (sortableHtml.match(/role="status"><\/span>/g) ?? []).length === 2 &&
  !sortableHtml.includes('g-reorder-ghost') &&
  !sortableHtml.includes('role="menu"')
) {
  ok('SortableList and KanbanBoard render the named lists, the closed grips and the empty live regions, and no ghost, on the server');
} else {
  fail('SortableList and KanbanBoard render the named lists, the closed grips and the empty live regions, and no ghost, on the server');
}

// 予定表（U-42・U-43）。today を渡せば、サーバーの時計と時間帯に関わらず同じ日に印が付く。「ほか」の窓は閉じたまま描き、
// いまの時刻の線は描かない（端末の時計で決まるので、描いた後に入れる。サーバーの時刻で描くと hydration で食い違う）。
const schedulerEvents = [
  { id: 'standup', title: '朝会', start: '2026-10-20T09:30', end: '2026-10-20T10:00' },
  { id: 'trip', title: '出張', start: '2026-10-21', end: '2026-10-23' },
];
const schedulerMonthHtml = renderToString(
  h(Scheduler, { label: 'チームの予定', events: schedulerEvents, today: '2026-10-20', defaultDate: '2026-10-20', onEventSelect: noop, onEventChange: noop }),
);
const schedulerWeekHtml = renderToString(
  h(Scheduler, { label: 'チームの予定', events: schedulerEvents, today: '2026-10-20', defaultDate: '2026-10-20', defaultView: 'week', onSlotSelect: noop }),
);
if (
  /role="group"[^>]*aria-label="チームの予定"[^>]*data-view="month"/.test(schedulerMonthHtml) &&
  /role="toolbar"[^>]*aria-label="期間と表示"/.test(schedulerMonthHtml) &&
  textOf(schedulerMonthHtml).includes('2026年10月') &&
  (schedulerMonthHtml.match(/role="gridcell"/g) ?? []).length === 35 &&
  (schedulerMonthHtml.match(/role="gridcell"[^>]*tabindex="0"/g) ?? []).length === 1 &&
  /role="gridcell"[^>]*aria-label="2026年10月20日火曜日、予定 1 件"[^>]*aria-selected="true"[^>]*aria-current="date"/.test(schedulerMonthHtml) &&
  /role="gridcell"[^>]*aria-label="2026年10月12日月曜日、スポーツの日"/.test(schedulerMonthHtml) &&
  textOf(schedulerMonthHtml).includes('朝会、10月20日(火) 09:30〜10:00') &&
  textOf(schedulerMonthHtml).includes('出張、10月21日(水)〜10月23日(金)') &&
  /--g-sched-span:3/.test(schedulerMonthHtml) &&
  (schedulerMonthHtml.match(/<button[^>]*aria-expanded="false"[^>]*class="g-sched-more"|<button[^>]*class="g-sched-more"[^>]*aria-expanded="false"/g) ?? []).length === 4 &&
  !schedulerMonthHtml.includes('role="dialog"') &&
  /role="status"><\/span>/.test(schedulerMonthHtml) &&
  /data-view="week"/.test(schedulerWeekHtml) &&
  /role="grid"[^>]*aria-label="時間帯"/.test(schedulerWeekHtml) &&
  (schedulerWeekHtml.match(/data-sched-column="/g) ?? []).length === 7 &&
  /data-sched-column="2026-10-20"[^>]*data-today=""/.test(schedulerWeekHtml) &&
  /role="gridcell"[^>]*aria-label="2026年10月20日火曜日、09:30"/.test(schedulerWeekHtml) &&
  /inset-block-start:39\.583%/.test(schedulerWeekHtml) &&
  !schedulerWeekHtml.includes('g-sched-now')
) {
  ok('Scheduler renders the month grid with one tab stop, the named events and closed "more" buttons, and the week time grid without the now line, on the server');
} else {
  fail('Scheduler renders the month grid with one tab stop, the named events and closed "more" buttons, and the week time grid without the now line, on the server');
}

// 業務アプリの土台（P-41〜P-44）。確かめる窓と「表示を変える」の窓は閉じたまま描き、保存の帯の status は空で置いておく。
// ダッシュボードの最後の更新は、timeZone が無ければ UTC で描く。カードは layout の並びで、隠したものは描かない。
const businessHtml = render(
  h(
    'div',
    null,
    h(ResourceListPage, {
      title: '顧客',
      label: '顧客の一覧',
      columns: [{ key: 'name', header: '会社', cell: (row) => row.name, sortable: true }],
      rows: [{ id: 'c1', name: '山田商店' }],
      getRowId: (row) => row.id,
      query: { text: '', view: 'all', filters: {}, sort: { key: 'name', direction: 'ascending' }, page: 1 },
      onQueryChange: noop,
      total: 1,
      pageCount: 1,
      views: [{ value: 'all', label: 'すべて', count: 1 }],
      searchLabel: '会社の名前で探す',
      filters: [{ key: 'plan', label: 'プラン', options: [{ value: 'pro', label: 'プロ' }] }],
    }),
    h(ResourceDetailPage, {
      name: '山田商店',
      sections: [{ id: 'contract', title: '契約', items: [{ term: 'プラン', details: 'プロ' }] }],
      aside: [{ id: 'owner', title: '担当', items: [{ term: '営業', details: '佐藤 葵' }] }],
      onDelete: noop,
    }),
    h(ResourceFormPage, {
      title: '顧客を編集',
      dirty: false,
      onSubmit: noop,
      onDiscard: noop,
      sections: [{ id: 'basic', title: '基本の情報', children: h('input', { 'aria-label': '会社の名前', defaultValue: '山田商店' }) }],
    }),
    h(DashboardPage, {
      updatedAt: '2026-10-26T00:41:00Z',
      stats: [{ id: 'revenue', label: '今月の売上', value: '¥1,204,000' }],
      widgets: [
        { id: 'sales', title: '売上の推移', size: 'full', children: 'グラフ' },
        { id: 'orders', title: '新しい注文', children: '注文の表' },
        { id: 'tasks', title: 'やること', size: 'third', error: true },
      ],
      layout: { order: ['tasks'], hidden: ['orders'] },
      onLayoutChange: noop,
    }),
  ),
);
// カードの格子だけを見る（閉じている「表示を変える」の窓の中には、隠したカードの名前もある）
const dashboardGridStart = businessHtml.indexOf('class="g-dashboard-grid"');
const dashboardGridEnd = businessHtml.indexOf('<dialog', dashboardGridStart);
const dashboardGrid = dashboardGridStart < 0 ? '' : businessHtml.slice(dashboardGridStart, dashboardGridEnd < 0 ? undefined : dashboardGridEnd);
for (const [label, passed] of [
  [
    'ResourceListPage renders the view tabs, the filter landmark, the count and the sorted column on the server',
    /role="tablist"[^>]*aria-label="表示の切り替え"/.test(businessHtml) &&
      /role="search"[^>]*aria-label="一覧の絞り込み"/.test(businessHtml) &&
      textOf(businessHtml).includes('プラン: すべて') &&
      /class="g-list-count"[^>]*>1 件</.test(businessHtml) &&
      /aria-sort="ascending"/.test(businessHtml),
  ],
  [
    'ResourceDetailPage renders the sections as named regions, the aside and no open dialog on the server',
    /<aside[^>]*aria-label="補足"/.test(businessHtml) && /class="g-resource-layout"[^>]*data-aside=""/.test(businessHtml) && textOf(businessHtml).includes('契約プランプロ') && !/<dialog[^>]*\sopen/.test(businessHtml),
  ],
  [
    'ResourceFormPage renders the save bar with an empty status and only the save button on the server',
    // 変えた所が無いので、いつも置いてある status は空で、その次が保存のボタン（破棄のボタンは間に無い）
    /class="g-resource-bar"><div class="g-settings-actions"><p class="g-settings-status" role="status"><\/p><button type="submit"/.test(businessHtml) && />保存</.test(businessHtml),
  ],
  [
    'DashboardPage renders the cards in the layout order without the hidden one, and the updated time in UTC, on the server',
    /aria-label="主な数字"/.test(businessHtml) &&
      textOf(businessHtml).includes('最終更新 2026/10/26 0:41') &&
      (dashboardGrid.match(/class="g-dashboard-cell"/g) ?? []).length === 2 &&
      textOf(dashboardGrid).indexOf('やること') >= 0 &&
      textOf(dashboardGrid).indexOf('やること') < textOf(dashboardGrid).indexOf('売上の推移') &&
      !textOf(dashboardGrid).includes('新しい注文') &&
      textOf(businessHtml).includes('新しい注文') &&
      /data-size="third"/.test(dashboardGrid) &&
      textOf(dashboardGrid).includes('このカードを読み込めませんでした'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// ファイルと取り込み（U-44・U-45・P-45・P-46）。受け皿と名前を聞く窓・確かめる窓は閉じたまま描き、読み上げの領域は空で置いておく。
// 更新日時は、timeZone が無ければ UTC で描く。CSV の読み書きは DOM を使わないので、サーバーでもそのまま動く。
const fileItems = [
  { id: 'f1', name: '見積書.pdf', size: 1_200_000, modified: '2026-10-20T00:12:00Z', type: 'PDF' },
  { id: 'd1', name: '資料', kind: 'folder' },
];
const fileBrowserHtml = render(h(FileBrowser, { label: '資料のファイル', view: 'grid', selectable: true, items: fileItems, onOpen: noop, onDropFiles: noop }));
const uploadListHtml = render(
  h(UploadList, {
    items: [
      { id: 'u1', name: '動画.mp4', status: 'uploading', progress: 0.45 },
      { id: 'u2', name: '見積書.pdf', status: 'done', size: 1_200_000 },
    ],
  }),
);
const fileManagerHtml = render(
  h(FileManagerPage, {
    path: [{ id: 'd1', name: '資料' }],
    onNavigate: noop,
    items: fileItems,
    onUpload: noop,
    onCreateFolder: noop,
    onDelete: noop,
    usage: { used: 4_200_000_000, total: 10_000_000_000 },
  }),
);
const importHtml = render(
  h(ImportPage, {
    title: '顧客を取り込む',
    fields: [
      { key: 'company', label: '会社名', required: true },
      { key: 'email', label: 'メール' },
    ],
    onImport: noop,
  }),
);
const csvText = toCsv([
  ['会社名', 'メモ'],
  ['高橋, 工業', '=1+1'],
]);
for (const [label, passed] of [
  [
    'FileBrowser renders the grid as a named list with folders first, a hidden drop target and an empty status on the server',
    /<ul class="g-files-grid" aria-label="資料のファイル"/.test(fileBrowserHtml) &&
      fileBrowserHtml.indexOf('data-kind="folder"') >= 0 &&
      fileBrowserHtml.indexOf('data-kind="folder"') < fileBrowserHtml.indexOf('data-kind="file"') &&
      /class="g-files-drop" aria-hidden="true"/.test(fileBrowserHtml) &&
      !/data-dragging/.test(fileBrowserHtml) &&
      /<p class="g-sr-only" role="status"><\/p>/.test(fileBrowserHtml) &&
      textOf(fileBrowserHtml).includes('1.2 MB'),
  ],
  [
    'UploadList renders the summary in a status region and a named progress bar only for the uploading row on the server',
    /class="g-uploads" role="group" aria-label="アップロード"/.test(uploadListHtml) &&
      /class="g-uploads-summary" role="status"/.test(uploadListHtml) &&
      textOf(uploadListHtml).includes('2 件中 1 件が完了') &&
      (uploadListHtml.match(/role="progressbar"/g) ?? []).length === 1 &&
      /aria-valuenow="45"/.test(uploadListHtml),
  ],
  [
    'FileManagerPage renders the path, the tools landmark, the list with the modified time in UTC, the usage and no open dialog on the server',
    /<nav class="g-breadcrumbs" aria-label="フォルダの場所"/.test(fileManagerHtml) &&
      /aria-current="page" tabindex="-1">資料</.test(fileManagerHtml) &&
      /role="search" aria-label="検索と表示"/.test(fileManagerHtml) &&
      /<time dateTime="2026-10-20T00:12:00.000Z">2026\/10\/20 0:12<\/time>/.test(fileManagerHtml) &&
      /aria-valuetext="10 GB のうち 4.2 GB を使用中"/.test(fileManagerHtml) &&
      /<input type="file" class="g-sr-only" tabindex="-1" aria-hidden="true" multiple=""/.test(fileManagerHtml) &&
      !/<dialog[^>]*\sopen/.test(fileManagerHtml),
  ],
  [
    'ImportPage renders the four steps with the first one current, the file field and the importable fields on the server',
    /<ol aria-label="取り込みの手順"/.test(importHtml) &&
      (importHtml.match(/class="g-step"/g) ?? []).length === 4 &&
      (importHtml.match(/aria-current="step"/g) ?? []).length === 1 &&
      /class="g-import-step" data-step="0"/.test(importHtml) &&
      /accept="\.csv,\.tsv,\.txt,text\/csv,text\/tab-separated-values,text\/plain"/.test(importHtml) &&
      textOf(importHtml).includes('取り込める項目会社名必須メール'),
  ],
  [
    'toCsv and parseCsv round-trip quoted fields and neutralise formulas without the DOM',
    csvText === '\ufeff会社名,メモ\r\n"高橋, 工業",\'=1+1' && JSON.stringify(parseCsv(csvText)) === JSON.stringify([['会社名', 'メモ'], ['高橋, 工業', "'=1+1"]]),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 入力部品②（I-38〜I-41）。一覧もカレンダーも閉じたまま描き、選んだ値は隠した欄で送れる。読み上げの領域は空で置いておく。
// その場の編集は表示のボタンで描く。カードの番号と有効期限の関数は DOM を使わないので、サーバーの検査にもそのまま使える。
const multiSelectHtml = render(
  h(ModalMultiSelect, {
    'aria-label': '担当',
    name: 'owners',
    defaultValue: ['suzuki', 'sato'],
    options: [
      { value: 'sato', label: '佐藤 美咲' },
      { value: 'suzuki', label: '鈴木 大輔' },
    ],
  }),
);
const dateTimeHtml = render(h(ModalDateTimePicker, { 'aria-label': '開始', name: 'start', defaultValue: '2026-10-18T19:30' }));
const inlineEditHtml = render(h(InlineEdit, { label: 'プロジェクト名', defaultValue: '四半期の計画', onSave: noop }));
const inlineReadOnlyHtml = render(h(InlineEdit, { label: 'メモ', readOnly: true }));
const paymentHtml = render(h(PaymentCardFields, { label: 'カード情報', name: 'card', required: true, defaultValue: { number: '378282246310005', expiry: '08/29', code: '', name: '' } }));
for (const [label, passed] of [
  [
    'MultiSelect renders the chosen values as tags in the chosen order, one hidden input each, a closed combobox and an empty status on the server',
    /class="g-input g-tags g-multi"/.test(multiSelectHtml) &&
      textOf(multiSelectHtml) === '鈴木 大輔佐藤 美咲' &&
      /role="combobox" aria-autocomplete="list" aria-expanded="false" aria-label="担当"/.test(multiSelectHtml) &&
      /<input type="hidden" name="owners" value="suzuki"\/><input type="hidden" name="owners" value="sato"\/>/.test(multiSelectHtml) &&
      /aria-label="鈴木 大輔 を取り除く"/.test(multiSelectHtml) &&
      !/role="listbox"/.test(multiSelectHtml) &&
      // 読み上げの節は、知らせるたびに中の節を作り直す形（同じ文でも読ませる）
      /<span class="g-sr-only" role="status"><span><\/span><\/span>/.test(multiSelectHtml),
  ],
  [
    'DateTimePicker renders a named group with the date and the time and submits one combined value on the server',
    /<div class="g-datetime" role="group" aria-label="開始">/.test(dateTimeHtml) &&
      textOf(dateTimeHtml) === '2026年10月18日(日)19:30' &&
      /aria-label="時刻"/.test(dateTimeHtml) &&
      /<input type="hidden" name="start" value="2026-10-18T19:30"\/>/.test(dateTimeHtml) &&
      !/<dialog[^>]*\sopen/.test(dateTimeHtml),
  ],
  [
    'InlineEdit renders the value as a button named with the label and the value, and a read-only one as plain text on the server',
    /<button type="button" class="g-inline-edit-view" aria-label="プロジェクト名「四半期の計画」を編集">/.test(inlineEditHtml) &&
      !/<input|<textarea/.test(inlineEditHtml) &&
      textOf(inlineEditHtml) === '四半期の計画' &&
      /<span class="g-inline-edit-static"><span class="g-inline-edit-text" data-placeholder="">/.test(inlineReadOnlyHtml) &&
      textOf(inlineReadOnlyHtml) === '未設定' &&
      !/<button/.test(inlineReadOnlyHtml),
  ],
  [
    'PaymentCardFields renders the grouped number, the autocomplete tokens, the brand as the description and the code length of the brand on the server',
    /<fieldset class="g-field g-fieldset g-payment">/.test(paymentHtml) &&
      /autoComplete="cc-number" class="g-bare" name="card\.number" value="3782 822463 10005"/.test(paymentHtml) &&
      /autoComplete="cc-exp"[^>]*name="card\.expiry" value="08\/29"/.test(paymentHtml) &&
      /autoComplete="cc-csc"/.test(paymentHtml) &&
      /autoComplete="cc-name"/.test(paymentHtml) &&
      (paymentHtml.match(/inputMode="numeric"/g) ?? []).length === 3 &&
      textOf(paymentHtml).includes('American Express のカード') &&
      textOf(paymentHtml).includes('カードの表面にある 4 桁の数字') &&
      /<span class="g-sr-only" role="status">American Express のカード<\/span>/.test(paymentHtml),
  ],
  [
    'The card helpers format, recognise and validate numbers and expiry dates without the DOM',
    formatCardNumber('４２４２-4242 4242 4242') === '4242 4242 4242 4242' &&
      cardBrand('4242') === 'visa' &&
      cardCodeLength('amex') === 4 &&
      isCardNumber('4242424242424242') &&
      !isCardNumber('4242424242424241') &&
      formatCardExpiry('829') === '08/29' &&
      isCardExpiry('08/29', new Date('2026-10-18T00:00:00Z')) &&
      !isCardExpiry('08/26', new Date('2026-10-18T00:00:00Z')),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// リッチテキスト（I-42・I-43）。欄の中身は最初から HTML に入り、外から来た HTML は決まった要素だけになる。
const HOSTILE_RICH =
  '<h1 onclick="x()">題</h1><p style="color:red">本文は<b>太字</b>と<a href="javascript:alert(1)">危ない</a><a href="https://example.com/" target="_blank">安全</a>。</p><script>alert(1)</script><img src=x onerror=alert(1)>';
const CLEAN_RICH = '<h2>題</h2><p>本文は<strong>太字</strong>と危ない<a href="https://example.com/">安全</a>。</p>';
const richFieldHtml = render(
  h(Modal.Field, { label: '本文', help: '補足', required: true }, (control) =>
    h(RichTextEditor, { ...control, name: 'body', defaultValue: HOSTILE_RICH, placeholder: '本文を書く' }),
  ),
);
const richEmptyHtml = render(h(RichTextEditor, { 'aria-label': 'コメント', tools: ['bold', 'link'], disabled: true, name: 'comment' }));
const richContentHtml = render(h(RichTextContent, { html: HOSTILE_RICH }));
for (const [label, passed] of [
  [
    'RichTextEditor renders the sanitized value inside a textbox named by the Field label, three tool groups and the HTML as a hidden input on the server',
    /<label class="g-label" for="([^"]+)" id="\1-label">/.test(richFieldHtml) &&
      /id="([^"]+)" class="g-rich-body g-rich-text"[^>]* role="textbox" aria-multiline="true" aria-labelledby="\1-label" aria-describedby="\1-help" aria-required="true" aria-placeholder="本文を書く" contentEditable="true">/.test(
        richFieldHtml,
      ) &&
      richFieldHtml.includes(`contentEditable="true">${CLEAN_RICH}</div><input type="hidden" name="body" value="`) &&
      !/<script|onclick|onerror|javascript:|<img|style="color/.test(richFieldHtml) &&
      /role="toolbar" aria-label="書式"/.test(richFieldHtml) &&
      (richFieldHtml.match(/role="group"/g) ?? []).length === 3 &&
      (richFieldHtml.match(/<button/g) ?? []).length === 13,
  ],
  [
    'RichTextEditor with fewer tools, disabled and empty renders two disabled tools, an empty paragraph marked as empty and a disabled hidden input on the server',
    (richEmptyHtml.match(/<button disabled=""/g) ?? []).length === 2 &&
      /role="textbox" aria-multiline="true" aria-label="コメント" aria-disabled="true" data-empty="" contentEditable="false"><p><br><\/p><\/div>/.test(richEmptyHtml) &&
      /<input type="hidden" disabled="" name="comment" value=""\/>/.test(richEmptyHtml),
  ],
  [
    'RichTextContent renders only the fixed elements as elements, with phrase breaks, no script, event attribute or unsafe link, and an empty container for an empty value on the server',
    /^<div class="g-rich-text"><h2>/.test(richContentHtml) &&
      /<strong><span class="g-phrase">太字<\/span><\/strong>/.test(richContentHtml) &&
      /<a href="https:\/\/example\.com\/"><span class="g-phrase">安全<\/span><\/a>/.test(richContentHtml) &&
      textOf(richContentHtml) === '題本文は太字と危ない安全。' &&
      !/<script|onclick|onerror|javascript:|<img|target=|style=/.test(richContentHtml) &&
      render(h(RichTextContent, { html: '  <p> </p> ' })) === '<div class="g-rich-text"></div>',
  ],
  [
    'The rich text helpers sanitize, limit the formats to the given tools and normalise link targets without the DOM',
    sanitizeRichText(HOSTILE_RICH) === CLEAN_RICH &&
      sanitizeRichText(HOSTILE_RICH, { tools: ['link'] }) === '<p>題</p><p>本文は太字と危ない<a href="https://example.com/">安全</a>。</p>' &&
      sanitizeRichText('  <p> </p> ') === '' &&
      JSON.stringify(parseRichText('<p>a<b>b</b></p>')) === '[{"tag":"p","children":["a",{"tag":"strong","children":["b"]}]}]' &&
      linkHref('example.com') === 'https://example.com' &&
      linkHref('javascript:alert(1)') === null,
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 動画と音声のプレーヤー（U-46・U-47）。操作の帯は最初から HTML に入る。サーバーでは長さも、全画面にできるかも
// 分からないので、再生位置は使えない状態で描き、全画面のボタンは出さない（ブラウザで分かってから出す）。
const videoPlayerHtml = render(
  h(VideoPlayer, {
    label: '製品の紹介',
    poster: '/intro.jpg',
    src: [
      { src: '/intro.webm', type: 'video/webm' },
      { src: '/intro.mp4', type: 'video/mp4' },
    ],
    tracks: [
      { src: '/intro.ja.vtt', srcLang: 'ja', label: '日本語', default: true },
      { src: '/intro.en.vtt', srcLang: 'en', label: 'English' },
    ],
  }),
);
const audioPlayerHtml = render(h(AudioPlayer, { label: '今週の放送', src: '/show.mp3', playbackRates: [1] }));
const controlsOf = (markup) => [...markup.matchAll(/<(?:button|input)[^>]* aria-label="([^"]+)"/g)].map((match) => match[1]).join(' / ');
for (const [label, passed] of [
  [
    'VideoPlayer renders a named group, a video without browser controls, its sources, only the default caption track and the bar with a disabled seek slider on the server',
    videoPlayerHtml.includes('<div class="g-player" data-kind="video" role="group" aria-label="製品の紹介">') &&
      videoPlayerHtml.includes('<video class="g-player-video" poster="/intro.jpg" preload="metadata" playsInline="">') &&
      !/<video[^>]* (controls|autoplay|loop)/i.test(videoPlayerHtml) &&
      videoPlayerHtml.includes(
        '<source src="/intro.webm" type="video/webm"/><source src="/intro.mp4" type="video/mp4"/><track kind="subtitles" src="/intro.ja.vtt" srcLang="ja" label="日本語"/></video>',
      ) &&
      videoPlayerHtml.includes('<div class="g-player-bar" dir="ltr">') &&
      /<input type="range"[^>]* disabled=""[^>]* aria-label="再生位置" aria-valuetext="0 秒"/.test(videoPlayerHtml) &&
      videoPlayerHtml.includes('<span class="g-player-time" aria-hidden="true">–:––</span>') &&
      controlsOf(videoPlayerHtml) === '再生位置 / 再生 / ミュート / 音量 / 再生速度（1×） / 字幕',
  ],
  [
    'AudioPlayer renders an audio element without browser controls and a one-row bar that starts with the play button, without a speed button for a single rate, on the server',
    audioPlayerHtml.includes(
      '<div class="g-player" data-kind="audio" role="group" aria-label="今週の放送"><audio src="/show.mp3" preload="metadata"></audio><div class="g-player-bar" dir="ltr">',
    ) &&
      controlsOf(audioPlayerHtml) === '再生 / 再生位置 / ミュート / 音量' &&
      !/<track|g-player-frame/.test(audioPlayerHtml),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 画像の拡大・ビューア・前後の比較（U-48〜U-50）。絵の比率は、大きさを渡せば最初から決まり、渡さなければ 4 : 3 で始める
// （読み込んでから決め直す）。閉じたビューアは絵を 1 枚も置かない（閉じた窓の中の <img> も、ブラウザは読み込む）。
const zoomHtml = render(h(ImageZoom, { src: '/photo.jpg', alt: '港の朝', width: 1280, height: 960 }));
const zoomedHtml = render(h(ImageZoom, { src: '/photo.jpg', alt: '港の朝', defaultScale: 2 }));
const VIEWER_IMAGES = [
  { src: '/a.jpg', alt: '正面', caption: '正面から' },
  { src: '/b.jpg', alt: '側面' },
  { src: '/c.jpg', alt: '背面' },
  { src: '/d.jpg', alt: '付属品' },
];
const viewerHtml = render(h(ImageViewer, { open: true, onOpenChange: noop, label: '商品の写真', images: VIEWER_IMAGES }));
const viewerClosedHtml = render(h(ImageViewer, { open: false, onOpenChange: noop, label: '商品の写真', images: VIEWER_IMAGES }));
const compareHtml = render(
  h(ImageCompare, {
    label: '色の補正',
    before: { src: '/before.jpg', alt: '補正する前の写真', label: '補正前' },
    after: { src: '/after.jpg', alt: '補正した後の写真' },
    defaultValue: 40,
  }),
);
const slidesOf = (markup) => [...markup.matchAll(/<figure class="g-viewer-slide" role="group" aria-label="([^"]+)">/g)].map((match) => match[1]).join(' / ');
const imagesOf = (markup) => [...markup.matchAll(/<img [^>]*src="([^"]+)"/g)].map((match) => match[1]).join(' ');
for (const [label, passed] of [
  [
    'ImageZoom renders the image inside a named, focusable scroll viewport with its size, and the tools with zoom out and fit disabled at 100% on the server',
    zoomHtml.includes('<div class="g-zoom" style="--g-zoom-ratio:1.3333333333333333;--g-zoom-scale:1">') &&
      zoomHtml.includes(
        '<div class="g-scroll-viewport g-zoom-canvas" role="group" aria-label="表示範囲" tabindex="0"><img class="g-zoom-image" src="/photo.jpg" alt="港の朝" width="1280" height="960" draggable="false" decoding="async"/>',
      ) &&
      controlsOf(zoomHtml) === '縮小 / 拡大 / 全体を表示' &&
      /<button aria-disabled="true"[^>]* aria-label="縮小"/.test(zoomHtml) &&
      /<button aria-disabled="true"[^>]* aria-label="全体を表示"/.test(zoomHtml) &&
      !/<button aria-disabled="true"[^>]* aria-label="拡大"/.test(zoomHtml) &&
      zoomHtml.includes('<span class="g-sr-only" aria-live="polite">拡大率 100%</span>'),
  ],
  [
    'ImageZoom with defaultScale and no size starts zoomed at 4 : 3 with every tool enabled on the server',
    zoomedHtml.includes('<div class="g-zoom" data-zoomed="" style="--g-zoom-ratio:1.3333333333333333;--g-zoom-scale:2">') &&
      !zoomedHtml.includes('aria-disabled') &&
      zoomedHtml.includes('拡大率 200%'),
  ],
  [
    'ImageViewer open on the server renders a full view dialog without the open attribute, a named figure per image, only the current image and its neighbour, and the count with the previous button disabled',
    /<dialog id="[^"]+" class="g-dialog g-viewer" data-kind="view" data-size="full"/.test(viewerHtml) &&
      !/<dialog[^>]* open/.test(viewerHtml) &&
      viewerHtml.includes('<div class="g-viewer-track" tabindex="0" role="group" aria-label="商品の写真">') &&
      slidesOf(viewerHtml) === '4件中1件目 / 4件中2件目 / 4件中3件目 / 4件中4件目' &&
      imagesOf(viewerHtml) === '/a.jpg /b.jpg' &&
      textOf(viewerHtml).includes('正面から') &&
      /<button aria-disabled="true"[^>]* aria-label="前へ"/.test(viewerHtml) &&
      !/<button aria-disabled="true"[^>]* aria-label="次へ"/.test(viewerHtml) &&
      viewerHtml.includes('<span class="g-sr-only" aria-live="polite">4件中1件目</span>'),
  ],
  [
    'ImageViewer closed on the server keeps the figures but places no image, so nothing is loaded or preloaded',
    slidesOf(viewerClosedHtml) === '4件中1件目 / 4件中2件目 / 4件中3件目 / 4件中4件目' && !/<img|rel="preload"|g-zoom/.test(viewerClosedHtml),
  ],
  [
    'ImageCompare renders a named group with the before image, the after image in its clip, decorative tags and grip, and a range that says how much of each shows on the server',
    compareHtml.includes(
      '<div class="g-image-compare" role="group" aria-label="色の補正" style="--g-compare-at:40%"><img class="g-image-compare-image" src="/before.jpg" alt="補正する前の写真" draggable="false"/><span class="g-image-compare-tag" aria-hidden="true">補正前</span><div class="g-image-compare-after"><img class="g-image-compare-image" src="/after.jpg" alt="補正した後の写真" draggable="false"/><span class="g-image-compare-tag" aria-hidden="true">後</span></div><span class="g-image-compare-grip" aria-hidden="true">',
    ) && compareHtml.includes('<input type="range" class="g-image-compare-range" min="0" max="100" step="1" aria-label="仕切りの位置" aria-valuetext="補正前 40%・後 60%" value="40"/>'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 商品を見せる部品とページ（U-51〜U-53・I-44・P-47・P-48）。
const priceHtml = render(h(Price, { amount: 2480, compareAt: 3200, note: '税込' }));
const starsHtml = render(h(RatingStars, { value: 4.2, count: 1280 }));
const SHOP_PRODUCTS = [
  { id: 'shirt', name: 'リネンのシャツ', href: '/products/shirt', image: { src: '/shirt.jpg', alt: '' }, price: 8800, rating: { value: 4.2, count: 128 } },
  { id: 'cap', name: 'コットンの帽子', href: '/products/cap', image: { src: '/cap.jpg', alt: '' }, price: 3300, soldOut: true },
];
const productGridHtml = render(
  h(
    ProductGrid,
    { 'aria-label': 'おすすめ' },
    h(ProductCard, { name: 'リネンのシャツ', href: '/products/shirt', image: { src: '/shirt.jpg', alt: '' }, price: h(Price, { amount: 8800 }) }),
    null,
    h(ProductCard, { name: 'コットンの帽子', href: '/products/cap', image: { src: '/cap.jpg', alt: '' } }),
  ),
);
const tilesHtml = render(
  h(RadioCards, {
    'aria-label': '配送の方法',
    name: 'shipping',
    defaultValue: 'standard',
    options: [
      { value: 'standard', label: '標準配送', description: '3〜5 日でお届け', end: '¥500' },
      { value: 'pickup', label: '店舗で受け取る', disabled: true },
    ],
  }),
);
const productListHtml = render(
  h(ProductListPage, {
    title: 'シャツ',
    products: SHOP_PRODUCTS,
    total: 2,
    query: { facets: {}, sort: 'new', page: 1 },
    onQueryChange: noop,
    sortOptions: [
      { value: 'recommended', label: 'おすすめ順' },
      { value: 'new', label: '新しい順' },
    ],
  }),
);
const productDetailHtml = render(
  h(ProductDetailPage, {
    name: 'リネンのシャツ',
    images: [
      { src: '/shirt-front.jpg', alt: '白いシャツの正面' },
      { src: '/shirt-back.jpg', alt: '白いシャツの背中' },
    ],
    price: 8800,
    options: [{ id: 'size', label: 'サイズ', options: [{ value: 'm', label: 'M' }, { value: 'l', label: 'L', disabled: true }] }],
    stock: 'out',
    onAddToCart: noop,
    reviews: [{ id: 'r1', author: 'さとう', rating: 5, date: '2026-11-03', body: '軽くて涼しい。' }],
  }),
);
for (const [label, passed] of [
  [
    'Price renders the current price first, then the regular price struck through, each named for screen readers on the server',
    /^現在の価格 \D*2,480税込 通常価格 \D*3,200$/.test(textOf(priceHtml)) &&
      priceHtml.indexOf('class="g-sr-only"') < priceHtml.indexOf('class="g-price-now"') &&
      /<s class="g-price-was">\D*3,200<\/s><\/span>$/.test(priceHtml),
  ],
  [
    'RatingStars renders one image named with the scale, the rating and the count, and fills the stars to the ratio on the server',
    starsHtml.includes('role="img" aria-label="5段階中4.2（1,280件の評価）"') && starsHtml.includes('<span class="g-stars-fill" style="inline-size:84%">'),
  ],
  [
    'ProductGrid renders a named list with one item per card, each card an article whose heading holds the only link and whose image loads lazily, on the server',
    productGridHtml.startsWith('<ul class="g-products" role="list" aria-label="おすすめ"><li><article class="g-product" aria-labelledby="') &&
      (productGridHtml.match(/<li>/g) ?? []).length === 2 &&
      (productGridHtml.match(/<a /g) ?? []).length === 2 &&
      /<h3 id="[^"]+" class="g-product-name"><a class="g-product-link" href="\/products\/shirt">/.test(productGridHtml) &&
      (productGridHtml.match(/loading="lazy"/g) ?? []).length === 2 &&
      !/rel="preload"/.test(productGridHtml),
  ],
  [
    'RadioCards renders native radios in a named radiogroup, the chosen one checked, the description wired to the radio and the unavailable one disabled, on the server',
    tilesHtml.startsWith('<div role="radiogroup" aria-label="配送の方法" class="g-tiles" data-variant="card">') &&
      /<input type="radio" class="g-tile-input" id="([^"]+)" aria-describedby="\1-desc \1-end" name="shipping" checked="" value="standard"\/>/.test(tilesHtml) &&
      /<div class="g-tile" data-disabled=""><input type="radio"[^>]* disabled=""[^>]* value="pickup"\/>/.test(tilesHtml),
  ],
  [
    'ProductListPage renders the count as a status, the sort as a native select with the current order chosen, and the products as a list named by its heading, on the server',
    textOf(productListHtml.match(/<p class="g-results-count" role="status">.*?<\/p>/)?.[0] ?? '') === '2 件の商品' &&
      /<select[^>]* aria-label="並び順"[^>]*>/.test(productListHtml) &&
      /<option value="new" selected="">新しい順<\/option>/.test(productListHtml) &&
      /<ul class="g-products" role="list" aria-labelledby="[^"]+">/.test(productListHtml) &&
      textOf(productListHtml).includes('在庫なし'),
  ],
  [
    'ProductDetailPage renders the name as h1 after the gallery, loads only the main photo and the thumbnails while the viewer is closed, and keeps the sold-out button focusable with its reason, on the server',
    productDetailHtml.indexOf('class="g-shop-gallery"') < productDetailHtml.indexOf('<h1 class="g-shop-name">') &&
      (productDetailHtml.match(/<img /g) ?? []).length === 3 &&
      (productDetailHtml.match(/aria-current="true"/g) ?? []).length === 1 &&
      /^<button aria-disabled="true" aria-describedby="[^"]+-stock" type="submit" class="g-btn"(?![^>]* disabled="")/.test(productDetailHtml.match(/<button[^>]*type="submit"[^>]*>/)?.[0] ?? '') &&
      productDetailHtml.includes('<time dateTime="2026-11-03">2026年11月3日</time>'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 買うためのページ（P-49〜P-51）。金額はサーバーでも同じ文字で出る（通貨の記号は ICU の版で変わるので、数字で見る）。
const amountsOf = (markup) => textOf(markup.match(/<dl class="g-order-amounts">.*?<\/dl>/)?.[0] ?? '');
const cartHtml = render(
  h(CartPage, {
    lines: [
      { id: 'shirt', name: 'リネンのシャツ', href: '/products/shirt', options: 'ネイビー・M', price: 8800, quantity: 1 },
      { id: 'mug', name: '磁器のマグカップ', price: 1980, quantity: 2, maxQuantity: 5 },
    ],
    onQuantityChange: noop,
    onRemove: noop,
    checkoutHref: '/checkout',
  }),
);
const checkoutHtml = render(
  h(CheckoutPage, {
    items: [{ name: 'リネンのシャツ', quantity: 1, price: 8800 }],
    shippingMethods: [
      { value: 'standard', label: '通常配送', end: '無料' },
      { value: 'express', label: 'お急ぎ便', end: '¥990' },
    ],
    paymentMethods: [{ value: 'card', label: 'クレジットカード' }],
    onSubmit: noop,
  }),
);
const orderDetailHtml = render(
  h(OrderDetailPage, {
    orderNumber: 'A-1218-0042',
    placedAt: '2026-12-18T03:00:00Z',
    status: { label: '発送済み', tone: 'info' },
    progress: { steps: [{ label: 'ご注文の受付' }, { label: '発送' }, { label: 'お届け' }], current: 1 },
    shipment: { carrier: 'Atlas 運輸', trackingNumber: '1234-5678-9012', trackingHref: '/track' },
    items: [{ name: 'リネンのシャツ', href: '/products/shirt', quantity: 1, price: 8800 }],
    shippingFee: 0,
    shippingAddress: ['〒060-0001', '北海道 札幌市中央区 北一条西 1-1'],
    delivery: { method: '通常配送', timing: '3〜5 日でお届け' },
    payment: { method: 'クレジットカード', timing: 'ご注文の確定時' },
  }),
);
for (const [label, passed] of [
  [
    'CartPage renders the items as a list under a heading that counts them, names each quantity field and remove button with its product, and writes the undecided shipping as a note left out of the total, on the server',
    cartHtml.startsWith('<div class="g-cart">') &&
      textOf(cartHtml.match(/<h2 id="[^"]+" tabindex="-1" class="g-app-subtitle g-cart-heading">.*?<\/h2>/)?.[0] ?? '') === 'カートの商品（3 点）' &&
      cartHtml.includes('<ul class="g-cart-lines" role="list">') &&
      // 選んだもの（options）のある行は、名前に選んだものも入れる（同じ名前の色違いを見分ける）
      cartHtml.includes('aria-label="リネンのシャツ ネイビー・M の数量"') &&
      cartHtml.includes('aria-label="磁器のマグカップ の数量"') &&
      cartHtml.includes('aria-label="リネンのシャツ ネイビー・M をカートから削除"') &&
      cartHtml.includes('<dd class="g-order-amount-note">') &&
      /^小計\D*12,760送料注文の手続きで決まります合計（税込）\D*12,760$/.test(amountsOf(cartHtml)) &&
      /<a href="\/checkout" class="g-btn" data-variant="primary"/.test(cartHtml) &&
      cartHtml.includes('<p class="g-sr-only" role="status">'),
  ],
  [
    'CheckoutPage renders one form with the delivery fields in the shipping autofill section, the methods as unchecked radios in fieldsets whose legends are kept for screen readers only, and a submit button that goes on to the review, on the server',
    checkoutHtml.startsWith('<div class="g-checkout">') &&
      (checkoutHtml.match(/<form /g) ?? []).length === 1 &&
      checkoutHtml.includes('<form class="g-order-review-layout" noValidate="">') &&
      ['shipping family-name', 'shipping given-name', 'shipping postal-code', 'shipping address-level1', 'shipping tel'].every((name) => checkoutHtml.includes(`autoComplete="${name}"`)) &&
      /<fieldset id="[^"]+-shipping" class="g-field g-fieldset g-checkout-choice"><legend class="g-label"><span class="g-label-text"><span class="g-sr-only">/.test(checkoutHtml) &&
      (checkoutHtml.match(/<input type="radio"/g) ?? []).length === 3 &&
      !/<input type="radio"[^>]* checked=""/.test(checkoutHtml) &&
      /^小計\D*8,800送料配送の方法を選ぶと決まります合計（税込）\D*8,800$/.test(amountsOf(checkoutHtml)) &&
      textOf(checkoutHtml.match(/<button type="submit"[^>]*>.*?<\/button>/)?.[0] ?? '') === '注文内容の確認へ進む',
  ],
  [
    'OrderDetailPage renders the order date as a time, the progress as steps with only the current one marked, the tracking and product links, and no submit button, on the server',
    orderDetailHtml.startsWith('<div class="g-order-detail">') &&
      textOf(orderDetailHtml.match(/<time dateTime="2026-12-18T03:00:00\.000Z">.*?<\/time>/)?.[0] ?? '') === '2026年12月18日' &&
      orderDetailHtml.includes('<ol aria-label="お届けの状況" class="g-steps"') &&
      (orderDetailHtml.match(/aria-current="step"/g) ?? []).length === 1 &&
      orderDetailHtml.includes('<a href="/track">') &&
      orderDetailHtml.includes('<a href="/products/shirt">') &&
      /^小計\D*8,800送料無料合計（税込）\D*8,800$/.test(amountsOf(orderDetailHtml)) &&
      !/type="submit"/.test(orderDetailHtml),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 予約（I-45・P-52・P-53）。時刻の枠は、サーバーでも言語の慣習の時計で出る。予約の詳細の日時は、timeZone が無ければ
// UTC で描き、時間帯の名前を添える（どの時計での時刻かが、サーバーで描いた文字だけで分かる）。
const slotsHtml = renderToString(
  h(TimeSlots, {
    'aria-label': '来店の時刻',
    name: 'time',
    defaultValue: '14:00',
    slots: [{ time: '10:00' }, { time: '11:30', disabled: true }, { time: '14:00', note: '残り 1' }],
  }),
);
const bookingHtml = render(
  h(BookingPage, {
    services: [
      { value: 'cut', label: 'カット', duration: 60, price: 6600 },
      { value: 'consult', label: 'ご相談', duration: 15, price: 0 },
    ],
    calendar: { min: '2026-12-01', max: '2026-12-31' },
    slots: [{ time: '14:00' }, { time: '14:30', disabled: true }],
    defaultValues: { service: 'cut', date: '2026-12-24', time: '14:00' },
    onSubmit: noop,
  }),
);
const bookingDetailHtml = render(
  h(BookingDetailPage, {
    bookingNumber: 'B-1224-0017',
    placedAt: '2026-12-20T03:00:00Z',
    status: { label: '確定', tone: 'success' },
    start: '2026-12-24T05:00:00Z',
    end: '2026-12-24T06:00:00Z',
    service: 'カット',
    price: 6600,
    place: { name: 'Atlas サロン', lines: ['東京都渋谷区神宮前 1-2-3'], mapHref: '/map' },
    calendarEvent: { uid: 'B-1224-0017@example.com', title: 'Atlas サロン カット' },
  }),
);
const bookingFile = decodeURIComponent(bookingDetailHtml.match(/href="data:text\/calendar;charset=utf-8,([^"]*)"/)?.[1] ?? '');
const whenOf = (markup) => textOf(markup.match(/<time dateTime="2026-12-24T[^"]*">.*?<\/time>/)?.[0] ?? '');
for (const [label, passed] of [
  [
    'TimeSlots renders native radios in a named radiogroup in the given order, the times in the 24-hour clock of the language, the taken slot kept as disabled and the note wired as a description, on the server',
    slotsHtml.startsWith('<div role="radiogroup" aria-label="来店の時刻" class="g-tiles g-slots" data-variant="chip">') &&
      [...slotsHtml.matchAll(/<input type="radio"[^>]* value="([^"]+)"\/>/g)].map((m) => m[1]).join() === '10:00,11:30,14:00' &&
      [...slotsHtml.matchAll(/<label class="g-tile-label"[^>]*>(.*?)<\/label>/g)].map((m) => m[1]).join() === '10:00,11:30,14:00' &&
      /<input type="radio"[^>]* disabled="" name="time" value="11:30"\/>/.test(slotsHtml) &&
      /<input type="radio"[^>]* aria-describedby="([^"]+)" name="time" checked="" value="14:00"\/>.*?<span class="g-tile-desc" id="\1">/.test(slotsHtml),
  ],
  [
    'BookingPage renders one form with the service radios, the inline calendar and the time slots in named fieldsets, a status line that counts the open slots, and the summary with the end time worked out from the duration, on the server',
    bookingHtml.startsWith('<div class="g-booking">') &&
      (bookingHtml.match(/<form /g) ?? []).length === 1 &&
      bookingHtml.includes('<form class="g-order-review-layout" noValidate="">') &&
      /<fieldset id="[^"]+-service" class="g-field g-fieldset g-checkout-choice"><legend class="g-label"><span class="g-label-text"><span class="g-sr-only">/.test(bookingHtml) &&
      /<input type="radio"[^>]* name="service" checked="" value="cut"\/>/.test(bookingHtml) &&
      /<fieldset id="[^"]+-date" class="g-field g-fieldset"><legend class="g-label">.*?<\/legend><div class="g-calendar-inline" role="group">/.test(bookingHtml) &&
      /<td aria-selected="true"><button type="button" class="g-day" tabindex="0"[^>]* aria-label="2026年12月24日木曜日"/.test(bookingHtml) &&
      textOf(bookingHtml.match(/<fieldset id="[^"]+-time" class="g-field g-fieldset"><legend class="g-label"><span class="g-label-text">.*?<\/span>(?=<span class="g-label-badge")/)?.[0] ?? '') === '12月24日(木)の時刻' &&
      textOf(bookingHtml.match(/<p class="g-booking-state" role="status">.*?<\/p>/)?.[0] ?? '') === '空きが 1 枠あります。' &&
      /<input type="radio"[^>]* name="time" checked="" value="14:00"\/>/.test(bookingHtml) &&
      whenOf(bookingHtml) === '2026年12月24日(木) 14:00〜15:00' &&
      bookingHtml.includes('<time dateTime="2026-12-24T14:00">') &&
      textOf(bookingHtml.match(/<button type="submit"[^>]*>.*?<\/button>/)?.[0] ?? '') === '予約を確定する',
  ],
  [
    'BookingDetailPage renders the date and time in UTC with the zone name when no timeZone is given, each part kept unbroken, a calendar link that carries one event with the place and the booking number, and no submit button, on the server',
    bookingDetailHtml.startsWith('<div class="g-booking-detail">') &&
      whenOf(bookingDetailHtml) === '2026年12月24日(木) 05:00〜06:00 (UTC)' &&
      bookingDetailHtml.includes(
        '<time dateTime="2026-12-24T05:00:00.000Z"><span class="g-booking-keep">2026年12月24日(木)</span> <span class="g-booking-keep">05:00〜06:00</span> <span class="g-booking-keep">(UTC)</span></time>',
      ) &&
      bookingDetailHtml.includes(' download="B-1224-0017.ics">予定表に追加</a>') &&
      bookingFile ===
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//gassan//toICalendar//EN',
          'BEGIN:VEVENT',
          'UID:B-1224-0017@example.com',
          'DTSTAMP:20261220T030000Z',
          'DTSTART:20261224T050000Z',
          'DTEND:20261224T060000Z',
          'SUMMARY:Atlas サロン カット',
          'DESCRIPTION:予約番号: B-1224-0017',
          'LOCATION:Atlas サロン 東京都渋谷区神宮前 1-2-3',
          'END:VEVENT',
          'END:VCALENDAR',
          '',
        ].join('\r\n') &&
      bookingFile ===
        toICalendar({
          uid: 'B-1224-0017@example.com',
          title: 'Atlas サロン カット',
          start: '2026-12-24T05:00:00Z',
          end: '2026-12-24T06:00:00Z',
          updatedAt: '2026-12-20T03:00:00Z',
          description: '予約番号: B-1224-0017',
          location: 'Atlas サロン 東京都渋谷区神宮前 1-2-3',
        }) &&
      bookingDetailHtml.includes('<a href="/map">地図を見る</a>') &&
      !/type="submit"/.test(bookingDetailHtml),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// アプリの中のページ（P-13〜P-17）。見ている人の時間帯はサーバーでは分からないので、SiteProvider の timeZone が無ければ
// 日時は UTC で描く（hydration を終えてから見ている人の時間帯で描き直す。サーバーとブラウザで文字が食い違わない）。
const settingsHtml = render(
  h(SettingsPage, {
    profile: { name: '佐藤 葵', email: 'aoi@example.com', onSubmit: noop },
    sessions: { items: [{ id: 's1', device: 'MacBook', lastActive: '2026-10-23T00:30:00Z', current: true }], onRevoke: noop },
  }),
);
const membersHtml = render(
  h(MembersPage, {
    members: [
      { id: 'u1', name: '佐藤 葵', email: 'aoi@example.com', role: 'admin' },
      { id: 'u2', name: '鈴木 蓮', email: 'ren@example.com', role: 'editor' },
    ],
    roles: [
      { value: 'admin', label: '管理者' },
      { value: 'editor', label: '編集者' },
    ],
    currentUserId: 'u1',
    onRemove: noop,
  }),
);
const billingHtml = render(
  h(BillingPage, {
    plan: { name: 'Pro', price: 9000, periodEnd: '2026-11-01' },
    invoices: [{ id: '1', number: 'INV-1', date: '2026-10-01', amount: 9000, status: 'paid', href: '/invoices/1.pdf' }],
  }),
);
const onboardingHtml = render(
  h(OnboardingPage, {
    steps: [
      { id: 'workspace', title: 'ワークスペースを作る', content: h('p', null, '本文') },
      { id: 'invite', title: 'メンバーを招待する', content: h('p', null, '本文') },
    ],
    onComplete: noop,
  }),
);
const inviteHtml = render(h(InviteAcceptPage, { workspace: 'Mirai Design', inviter: '佐藤 葵', role: '編集者', signedIn: false }));
// 会話のページ（P-18 / P-19）。器の幅はサーバーでは分からないので、data-view と CSS で形を決める（チャットは一覧から）。
const chatPageHtml = render(
  h(ChatPage, {
    conversations: [
      { id: 'general', name: 'general', unread: 2, lastAt: '2026-10-23T00:30:00Z' },
      { id: 'ren', name: '鈴木 蓮', kind: 'direct' },
    ],
    current: 'general',
    onConversationChange: noop,
    messages: [{ id: 'm1', author: { id: 'ren', name: '鈴木 蓮' }, content: 'おはようございます', sentAt: '2026-10-23T00:30:00Z' }],
    currentUserId: 'aoi',
    onSend: noop,
  }),
);
const assistantPageHtml = render(
  h(AssistantPage, { messages: [], currentUserId: 'aoi', onSend: noop, suggestions: [{ id: 's1', label: '先月の売上をまとめて' }] }),
);
// メール（P-20）。一覧の日時もサーバーでは UTC で描く。
const mailboxHtml = render(
  h(MailboxPage, {
    folders: [{ id: 'inbox', label: '受信トレイ', unread: 2 }],
    currentFolder: 'inbox',
    onFolderChange: noop,
    messages: [{ id: 'm1', from: { name: '鈴木 蓮', email: 'ren@example.com' }, subject: '請求書の件', receivedAt: `${new Date().toISOString().slice(0, 10)}T00:30:00Z` }],
    onOpen: noop,
  }),
);
for (const [label, passed] of [
  ['SettingsPage renders the sections and writes times in UTC until hydration on the server', /autocomplete="email"/i.test(settingsHtml) && textOf(settingsHtml).includes('2026/10/23 0:30')],
  ['MembersPage leaves the current user without a checkbox on the server', (membersHtml.match(/type="checkbox"/g) ?? []).length === 2 && textOf(membersHtml).includes('鈴木 蓮')],
  ['BillingPage renders the price, the renewal date and the invoices on the server', textOf(billingHtml).includes('月額 ￥9,000') && /datetime="2026-11-01"/i.test(billingHtml) && billingHtml.includes('href="/invoices/1.pdf"')],
  ['OnboardingPage renders the progress with the current step on the server', onboardingHtml.includes('aria-current="step"') && textOf(onboardingHtml).includes('メンバーを招待する')],
  ['InviteAcceptPage sends signed-out visitors to sign in or sign up on the server', inviteHtml.includes('href="/login"') && inviteHtml.includes('href="/signup"')],
  [
    'ChatPage renders the list first, the unread count and the open conversation on the server',
    /data-view="list"/.test(chatPageHtml) && textOf(chatPageHtml).includes('未読 2件') && /role="log"[^>]*aria-label="general のメッセージ"/.test(chatPageHtml),
  ],
  ['AssistantPage renders the greeting, the suggestions and the note on the server', textOf(assistantPageHtml).includes('何をお手伝いしましょうか？') && textOf(assistantPageHtml).includes('先月の売上をまとめて') && assistantPageHtml.includes('g-assistant-note')],
  [
    'MailboxPage renders the folders, the unread row with its time in UTC and the empty reader on the server',
    textOf(mailboxHtml).includes('未読 2件') && textOf(mailboxHtml).includes('0:30') && textOf(mailboxHtml).includes('メールを選んでください') && /data-view="list"/.test(mailboxHtml),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 読む（U-54・U-55・I-43・P-54〜P-56）。目次のいまの節はスクロールで決まるので、サーバーでは、どれも示さない。
// 本文の見出しの id は、出てくる順の番号で作るので、サーバーで描いた本文と目次で揃う。
const READING_TOC = [
  { id: 'install', title: 'インストール' },
  { id: 'package', title: 'パッケージで入れる', level: 3 },
  { id: 'usage', title: '使い方' },
];
const READING_HTML = '<p>前書き</p><h2>枠を消さない</h2><p>本文</p><h3>取り消し線で伝える</h3><p>本文</p><h2>まとめ</h2><p>本文</p>';
const READING_TITLE = '埋まった予約の枠を、消さずに見せる';
const tocHtml = renderToString(h(TableOfContents, { items: READING_TOC }));
const articleCardsHtml = render(
  h(
    ArticleGrid,
    { 'aria-label': '新しい記事' },
    h(ArticleCard, {
      title: READING_TITLE,
      href: '/blog/slots',
      image: { src: '/cover.png', alt: '' },
      category: '設計',
      excerpt: '埋まっている枠を消すと、ほかの枠の位置が動く。',
      author: '佐藤 あおい',
      date: '2026-12-01',
      readingMinutes: 5,
    }),
  ),
);
const readingOutline = richTextOutline(READING_HTML, { idPrefix: 'sec' });
const articleHtml = render(
  h(
    ArticlePage,
    {
      title: READING_TITLE,
      description: '押そうとした枠が、指の下で別の時刻に変わる。',
      category: { label: '設計', href: '/blog/category/design' },
      author: { name: '佐藤 あおい', bio: 'デザインエンジニア。' },
      published: '2026-12-01',
      updated: '2026-12-10',
      readingMinutes: 5,
      toc: readingOutline,
      tags: [{ label: '予約', href: '/blog/tag/booking' }],
      previous: { title: '前の記事の題', href: '/blog/previous' },
      next: { title: '次の記事の題', href: '/blog/next' },
    },
    h(RichTextContent, { html: READING_HTML, headingIdPrefix: 'sec' }),
  ),
);
const articleListHtml = render(
  h(ArticleListPage, {
    articles: [{ id: '1', title: '生年月日の欄を、3 つに分ける理由', href: '/blog/birth-date', date: '2026-11-20' }],
    featured: { id: '0', title: READING_TITLE, href: '/blog/slots' },
    categories: [
      { label: 'すべて', href: '/blog' },
      { label: '設計', href: '/blog/category/design' },
    ],
    currentCategory: '/blog',
    page: 2,
    pageCount: 3,
    getPageHref: (page) => `/blog?page=${String(page)}`,
    feedHref: '/blog/feed.xml',
  }),
);
const articleListEmptyHtml = render(h(ArticleListPage, { articles: [], page: 1, pageCount: 1, getPageHref: () => '/blog' }));
const docsHtml = render(
  h(
    DocsPage,
    {
      title: 'インストール',
      description: 'パッケージを入れて、最初の部品を画面に出すまで。',
      nav: [
        {
          title: 'はじめに',
          items: [
            { label: '概要', href: '/docs' },
            { label: 'インストール', href: '/docs/install' },
          ],
        },
        { title: 'ガイド', items: [{ label: 'フォーム', href: '/docs/forms', items: [{ label: '検証', href: '/docs/forms/validation' }] }] },
      ],
      href: '/docs/install',
      toc: READING_TOC,
      updated: '2026-12-10',
      editHref: 'https://example.com/edit/install',
    },
    h('p', null, '本文'),
  ),
);
/** 横の案内（面の中の同じ案内を除く）。 */
const docsSidebar = docsHtml.match(/<div class="g-scroll g-docs-sidebar">[\s\S]*?<\/nav>/)?.[0] ?? '';
for (const [label, passed] of [
  [
    'TableOfContents renders a nav named by its heading with the links in order, the level 3 item nested in the item before it, and no current section on the server',
    /^<nav class="g-toc" aria-labelledby="([^"]+)"><h2 id="\1" class="g-toc-title">/.test(tocHtml) &&
      textOf(tocHtml.match(/<h2 [^>]*>.*?<\/h2>/)?.[0] ?? '') === 'このページの内容' &&
      [...tocHtml.matchAll(/<a href="#([^"]+)" class="g-toc-link">/g)].map((m) => m[1]).join() === 'install,package,usage' &&
      /<a href="#install" class="g-toc-link">.*?<\/a><ol class="g-toc-list"><li><a href="#package"/.test(tocHtml) &&
      !tocHtml.includes('aria-current'),
  ],
  [
    'ArticleCard renders a named article in a list item with one link, in its heading, a lazy image, the date in a time element and the reading time, on the server',
    articleCardsHtml.startsWith('<ul class="g-article-cards" role="list" aria-label="新しい記事"><li><article class="g-article-card" data-orientation="vertical" aria-labelledby="') &&
      (articleCardsHtml.match(/<a /g) ?? []).length === 1 &&
      /<h3 id="[^"]+" class="g-article-card-title"><a class="g-article-card-link" href="\/blog\/slots">/.test(articleCardsHtml) &&
      articleCardsHtml.includes('<img class="g-article-card-image" src="/cover.png" alt="" loading="lazy" decoding="async"/>') &&
      articleCardsHtml.includes('<li>佐藤 あおい</li><li><time dateTime="2026-12-01">2026年12月1日</time></li><li>5分で読めます</li>'),
  ],
  [
    'richTextOutline returns the headings in order with numbered ids, and RichTextContent puts the same ids on the headings, without a DOM',
    JSON.stringify(readingOutline) ===
      JSON.stringify([
        { id: 'sec-1', title: '枠を消さない', level: 2 },
        { id: 'sec-2', title: '取り消し線で伝える', level: 3 },
        { id: 'sec-3', title: 'まとめ', level: 2 },
      ]) && [...articleHtml.matchAll(/<h([23]) id="(sec-\d)" tabindex="-1">/g)].map((m) => `${m[1]}:${m[2]}`).join() === '2:sec-1,3:sec-2,2:sec-3',
  ],
  [
    'ArticlePage renders the header, the table of contents before the body, the dates in time elements and the tags inside one article, and the previous and next links after it, on the server',
    textOf(articleHtml.match(/<h1 class="g-article-title">.*?<\/h1>/)?.[0] ?? '') === READING_TITLE &&
      [...articleHtml.matchAll(/<a href="#(sec-\d)" class="g-toc-link">/g)].map((m) => m[1]).join() === 'sec-1,sec-2,sec-3' &&
      articleHtml.indexOf('class="g-toc g-article-toc"') > 0 &&
      articleHtml.indexOf('class="g-toc g-article-toc"') < articleHtml.indexOf('class="g-article-body g-prose"') &&
      articleHtml.includes('<time dateTime="2026-12-01">2026年12月1日</time>') &&
      articleHtml.includes('<time dateTime="2026-12-10">2026年12月10日</time>') &&
      /<article class="g-article" data-toc="">[\s\S]*<ul class="g-article-tags" role="list" aria-label="タグ">[\s\S]*<\/article><div class="g-article-after"><nav class="g-pager" aria-label="前後の記事"><a href="\/blog\/previous" class="g-pager-link g-pager-previous">/.test(
        articleHtml,
      ) &&
      textOf(articleHtml.match(/<a href="\/blog\/next" class="g-pager-link g-pager-next">.*?<\/a>/)?.[0] ?? '') === '次の記事次の記事の題',
  ],
  [
    'ArticleListPage renders the default title, the category links with one current, the featured card laid sideways, the cards with h2 titles and the pagination as links, on the server',
    textOf(articleListHtml.match(/<h1 class="g-public-title">.*?<\/h1>/)?.[0] ?? '') === 'ブログ' &&
      articleListHtml.includes('<nav class="g-articles-categories" aria-label="カテゴリー"><ul role="list"><li><a href="/blog" class="g-articles-category" aria-current="page">') &&
      (articleListHtml.match(/class="g-articles-category" aria-current="page"/g) ?? []).length === 1 &&
      articleListHtml.includes('<div class="g-articles-featured"><article class="g-article-card" data-orientation="horizontal"') &&
      (articleListHtml.match(/<h2 id="[^"]+" class="g-article-card-title">/g) ?? []).length === 2 &&
      articleListHtml.includes('<a class="g-pagination-link" aria-label="2ページ目" aria-current="page" href="/blog?page=2">2</a>') &&
      articleListHtml.includes('aria-label="次のページ" href="/blog?page=3"') &&
      articleListHtml.includes('<a href="/blog/feed.xml" class="g-auth-link">'),
  ],
  [
    'ArticleListPage renders the empty state, and no list, categories or pagination, when there is no article, on the server',
    textOf(articleListEmptyHtml).includes('まだ記事がありません') &&
      !articleListEmptyHtml.includes('g-article-cards') &&
      !articleListEmptyHtml.includes('g-articles-categories') &&
      !articleListEmptyHtml.includes('g-pagination'),
  ],
  [
    'DocsPage renders the side navigation with the current page, the breadcrumbs and the previous and next pages worked out from the navigation, the menu button collapsed and the sheet closed, on the server',
    (docsSidebar.match(/aria-current="page"/g) ?? []).length === 1 &&
      docsSidebar.includes('<a href="/docs/install" class="g-docs-nav-link" aria-current="page">') &&
      /<a href="\/docs\/forms" class="g-docs-nav-link">.*?<\/a><ul class="g-docs-nav-list" role="list"><li><a href="\/docs\/forms\/validation"/.test(docsSidebar) &&
      textOf(docsHtml.match(/<nav aria-label="パンくずリスト" class="g-breadcrumbs">.*?<\/nav>/)?.[0] ?? '') === 'はじめにインストール' &&
      /<nav class="g-pager" aria-label="前後のページ"><a href="\/docs" class="g-pager-link g-pager-previous">.*?<\/a><a href="\/docs\/forms" class="g-pager-link g-pager-next">/.test(docsHtml) &&
      docsHtml.includes('<button aria-haspopup="dialog" aria-expanded="false" type="button" class="g-btn"') &&
      /<dialog [^>]*data-placement="start" aria-label="ページの一覧">/.test(docsHtml) &&
      !/<dialog [^>]* open(=|>| )/.test(docsHtml) &&
      docsHtml.includes('<time dateTime="2026-12-10">2026年12月10日</time>'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// コミュニティ（U-56〜U-58・P-57〜P-59）。相対の時刻は「いま」で変わるので、日付になる古い日時で見る。
const COMMUNITY_AUTHOR = { name: '佐藤 あおい', handle: 'aoi', href: '/u/aoi' };
const COMMUNITY_POST = { id: 'p1', author: COMMUNITY_AUTHOR, date: '2025-06-10T03:00:00Z', content: '予約の枠を、消さずに残す。', href: '/p/p1', replyCount: 3, likeCount: 12_300, liked: true };
const COMMUNITY_COMMENTS = [
  {
    id: 'c1',
    author: { name: '森 はると' },
    date: '2025-06-11T03:00:00Z',
    content: '色だけに頼らないためですか。',
    replyCount: 3,
    replies: [{ id: 'c1-1', author: COMMUNITY_AUTHOR, date: '2025-06-12T03:00:00Z', content: 'そうです。' }],
  },
  { id: 'c2', author: { name: '林 みお' }, date: '2025-06-13T03:00:00Z', content: '消した。', deleted: true },
];
const reactionHtml = renderToString(h(ReactionButton, { label: 'いいね', pressed: true, count: 12_300, onPressedChange: noop }));
const postHtml = render(h(Post, { author: COMMUNITY_AUTHOR, date: COMMUNITY_POST.date, href: '/p/p1', replyHref: '/p/p1', replyCount: 3, onLikeChange: noop, likeCount: 12 }, '本文'));
const threadHtml = render(h(CommentThread, { label: 'コメント', comments: COMMUNITY_COMMENTS, onReply: noop, onLikeChange: noop, onLoadReplies: noop }));
const feedHtml = render(h(FeedPage, { posts: [COMMUNITY_POST], onPost: noop, currentUser: COMMUNITY_AUTHOR, newCount: 2, onShowNew: noop, hasMore: true, onLoadMore: noop, onLikeChange: noop }));
const feedLoadingHtml = render(h(FeedPage, { posts: [], loading: true }));
const postDetailHtml = render(h(PostDetailPage, { backHref: '/feed', post: COMMUNITY_POST, comments: COMMUNITY_COMMENTS, commentCount: 5, onComment: noop, onLikeChange: noop }));
const profileHtml = render(
  h(ProfilePage, {
    user: { ...COMMUNITY_AUTHOR, cover: '/cover.png', bio: 'デザインエンジニア。' },
    stats: [{ label: 'フォロワー', value: 12_300, href: '/u/aoi/followers' }],
    following: true,
    onFollowChange: noop,
    posts: [COMMUNITY_POST],
  }),
);
for (const [label, passed] of [
  [
    'ReactionButton renders a toggle button with aria-pressed, a hidden icon, its name for screen readers and the compact count, on the server',
    reactionHtml.startsWith('<button type="button" class="g-reaction" data-kind="like" aria-pressed="true">') &&
      reactionHtml.includes('aria-hidden="true"') &&
      reactionHtml.includes('<span class="g-sr-only">いいね</span> <span class="g-reaction-count">1.2万</span>'),
  ],
  [
    'Post renders an article named by the author and the time, a decorative avatar, the date in a time element with the absolute time in its title, the reply link and only the buttons it was given, on the server',
    /^<article class="g-post" aria-labelledby="[^"]+-name [^"]+-time">/.test(postHtml) &&
      postHtml.includes('<span class="g-post-avatar" aria-hidden="true">') &&
      postHtml.includes('<a href="/u/aoi">佐藤 あおい</a>') &&
      /<a href="\/p\/p1"><time id="[^"]+" dateTime="2025-06-10T03:00:00.000Z" title="2025\/06\/10 3:00">2025年6月10日<\/time><\/a>/.test(postHtml) &&
      /<a class="g-reaction" href="\/p\/p1">.*?<span class="g-sr-only">返信<\/span> <span class="g-reaction-count">3<\/span><\/a>/.test(postHtml) &&
      (postHtml.match(/<button /g) ?? []).length === 1 &&
      postHtml.includes('data-kind="like" aria-pressed="false"'),
  ],
  [
    'CommentThread renders a named list with the replies nested in their item, the reply buttons collapsed and no form, the replaced text of a deleted comment and the button for the remaining replies, on the server',
    threadHtml.includes('<ul class="g-comment-list" role="list" aria-label="コメント">') &&
      // 項目の tabindex は、読み込んだ続きの最初の項目へフォーカスを移すため（Tab の順には入らない）
      /<li class="g-comment-item" tabindex="-1"><article class="g-comment"[\s\S]*?<\/article><ul id="[^"]+" class="g-comment-replies" role="list"><li class="g-comment-item" tabindex="-1">/.test(threadHtml) &&
      (threadHtml.match(/<button type="button" class="g-comment-action" aria-expanded="false">返信<\/button>/g) ?? []).length === 2 &&
      /<button type="button" class="g-comment-action" aria-expanded="true" aria-controls="[^"]+">返信 3件/.test(threadHtml) &&
      !threadHtml.includes('<form') &&
      textOf(threadHtml).includes('このコメントは削除されました') &&
      !threadHtml.includes('消した。') &&
      textOf(threadHtml).includes('ほかの返信を表示（2件）') &&
      threadHtml.includes('<p class="g-sr-only" role="status"></p>'),
  ],
  [
    'FeedPage renders the heading, the composer, the button for new posts, the named list of posts and the load-more button, and the skeleton while loading, on the server',
    textOf(feedHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? '') === 'ホーム' &&
      /<form class="g-feed-composer"><span class="g-feed-composer-avatar" aria-hidden="true">/.test(feedHtml) &&
      feedHtml.includes('aria-label="投稿の内容"') &&
      textOf(feedHtml).includes('新しい投稿を表示（2件）') &&
      feedHtml.includes('<ul class="g-feed-list" role="list" aria-label="投稿" tabindex="-1"><li tabindex="-1"><article class="g-post"') &&
      feedHtml.includes('data-kind="like" aria-pressed="true"') &&
      textOf(feedHtml).includes('さらに読み込む') &&
      feedLoadingHtml.includes('<div class="g-feed-loading" aria-busy="true"><p class="g-sr-only" role="status">') &&
      !feedLoadingHtml.includes('g-feed-list'),
  ],
  [
    'PostDetailPage renders the back link, the post without a link on its time, and the comments region named by its heading with the count, the composer and the thread, on the server',
    /<p class="g-post-detail-back"><a href="\/feed" class="g-auth-link">/.test(postDetailHtml) &&
      /<span class="g-post-time"><time /.test(postDetailHtml.match(/<article class="g-post"[\s\S]*?<\/article>/)?.[0] ?? '') &&
      !(postDetailHtml.match(/<article class="g-post"[\s\S]*?<\/article>/)?.[0] ?? '').includes('href="/p/p1"') &&
      /<section class="g-post-detail-comments" aria-labelledby="([^"]+)"><h2 id="\1" class="g-post-detail-heading">/.test(postDetailHtml) &&
      textOf(postDetailHtml.match(/<h2 [^>]*class="g-post-detail-heading">[\s\S]*?<\/h2>/)?.[0] ?? '') === 'コメント5件' &&
      postDetailHtml.includes('aria-label="コメントを書く"') &&
      postDetailHtml.includes('<ul class="g-comment-list" role="list" aria-label="コメント">'),
  ],
  [
    'ProfilePage renders the name as the h1, a decorative cover and avatar, the follow button named by its state with the hint as its description, the compact stats and the posts, on the server',
    profileHtml.includes('<h1 class="g-profile-name">佐藤 あおい</h1>') &&
      profileHtml.includes('<div class="g-profile-cover"><img src="/cover.png" alt=""/></div>') &&
      profileHtml.includes('<span class="g-profile-avatar" aria-hidden="true">') &&
      /<button [^>]*aria-describedby="([^"]+)"[^>]*>.*?フォロー中.*?<\/button><span id="\1" hidden="">押すと、フォローをやめます<\/span>/.test(profileHtml) &&
      !profileHtml.includes('aria-pressed="true" data-variant') &&
      profileHtml.includes('<ul class="g-profile-stats" role="list" aria-label="投稿とフォローの数"><li><a href="/u/aoi/followers"><strong>1.2万</strong> ') &&
      textOf(profileHtml.match(/<ul class="g-profile-stats"[\s\S]*?<\/ul>/)?.[0] ?? '') === '1.2万 フォロワー' &&
      profileHtml.includes('<ul class="g-feed-list" role="list" aria-label="投稿" tabindex="-1">'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// ランディングの節（P-60〜P-63）と、順番待ち（P-64）。
const heroHtml = render(
  h(HeroSection, {
    eyebrow: '新機能',
    title: '予約を、取りこぼさない',
    description: '空きの確認から確定までを、1 枚のページで。',
    primary: { label: '無料で始める', href: '/sign-up' },
    secondary: { label: 'デモを見る', href: '/demo' },
    note: 'クレジットカードは要りません',
    media: h('img', { src: '/shot.png', alt: '予約の画面' }),
  }),
);
const featureHtml = render(
  h(FeatureSection, {
    title: '毎日の仕事を、軽くする',
    features: [
      { title: '予約の枠', description: '埋まった枠も残す。', icon: h('svg'), href: '/features/slots' },
      { title: '通知', description: '読んだものを分ける。' },
    ],
  }),
);
const testimonialHtml = render(
  h(TestimonialSection, {
    title: 'お客様の声',
    logos: [{ name: 'Atlas', src: '/atlas.svg' }, { name: 'Borealis' }],
    testimonials: [{ quote: '離れる人が減りました。', name: '佐藤 あおい', role: 'デザイン責任者', link: { label: 'Atlas の事例を読む', href: '/cases/atlas' } }],
  }),
);
const ctaHtml = render(h(CtaSection, { title: '今日から始める', description: '5 分で使い始められます。', primary: { label: '無料で始める', href: '/sign-up' } }));
const waitlistHtml = render(h(WaitlistPage, { onSubmit: noop, count: 12_840, layout: false }));
for (const [label, passed] of [
  [
    'HeroSection renders the eyebrow, the h1, the description, one primary link, the note and the media in reading order on the server',
    heroHtml.includes('<div class="g-hero" data-variant="center">') &&
      /<p class="g-landing-eyebrow">.*?<\/p><h1 class="g-hero-title">.*?<\/h1><p class="g-hero-description">.*?<\/p><div class="g-landing-actions">.*?<\/div><p class="g-landing-note">.*?<\/p><\/div><div class="g-hero-media"><img src="\/shot.png" alt="予約の画面"\/><\/div>/.test(
        heroHtml,
      ) &&
      textOf(heroHtml.match(/<h1[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? '') === '予約を、取りこぼさない' &&
      (heroHtml.match(/data-variant="primary"/g) ?? []).length === 1 &&
      /<a href="\/sign-up" class="g-btn" data-variant="primary">/.test(heroHtml),
  ],
  [
    'FeatureSection renders a section named by its heading, the list, decorative icons, h3 titles and the title as the link on the server',
    /<section class="g-features" aria-labelledby="([^"]+)"><div class="g-landing-header"><h2 id="\1" class="g-landing-title">/.test(featureHtml) &&
      featureHtml.includes('<ul class="g-feature-list" data-cols="3">') &&
      featureHtml.includes('<span class="g-feature-icon" aria-hidden="true"><svg></svg></span>') &&
      /<h3 class="g-feature-title"><a href="\/features\/slots">.*?<\/a><\/h3>/.test(featureHtml) &&
      (featureHtml.match(/<a /g) ?? []).length === 1,
  ],
  [
    'TestimonialSection renders the named logo list with the company names as alt text, and each voice as figure / blockquote / figcaption with a decorative avatar on the server',
    testimonialHtml.includes('<ul class="g-logos" aria-label="ご利用いただいている企業"><li><img src="/atlas.svg" alt="Atlas" loading="lazy"/></li><li><span class="g-logo-name">Borealis</span></li></ul>') &&
      testimonialHtml.includes('<ul class="g-testimonial-list" data-single="">') &&
      /<figure class="g-testimonial"><blockquote class="g-testimonial-quote"><p>.*?<\/p><\/blockquote><figcaption class="g-testimonial-by"><span class="g-testimonial-avatar" aria-hidden="true">/.test(testimonialHtml) &&
      /<p class="g-testimonial-link"><a href="\/cases\/atlas">/.test(testimonialHtml),
  ],
  [
    'CtaSection renders a section named by its heading with the description and the primary link on the server',
    /<section class="g-cta" aria-labelledby="([^"]+)"><div class="g-cta-panel"><div class="g-landing-header"><h2 id="\1" class="g-landing-title">/.test(ctaHtml) &&
      /<a href="\/sign-up" class="g-btn" data-variant="primary">/.test(ctaHtml) &&
      !ctaHtml.includes('g-landing-note'),
  ],
  [
    'WaitlistPage renders the default heading, the email field, the consent, the submit button and the formatted count on the server',
    textOf(waitlistHtml.match(/<h1[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? '') === '順番待ちに登録' &&
      /<input [^>]*type="email"/.test(waitlistHtml) &&
      /<input [^>]*type="checkbox"/.test(waitlistHtml) &&
      textOf(waitlistHtml.match(/<button [^>]*type="submit"[\s\S]*?<\/button>/)?.[0] ?? '') === '順番待ちに登録する' &&
      textOf(waitlistHtml.match(/<p class="g-waitlist-count">[\s\S]*?<\/p>/)?.[0] ?? '') === '12,840 人が登録しています' &&
      !waitlistHtml.includes('g-waitlist-done'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 「役に立ちましたか」（U-59）・勧める可能性のアンケート（I-46）と、ヘルプセンター・問い合わせ（P-65〜P-67）。
const helpfulHtml = render(h(ArticleFeedback, { onVote: noop, onComment: noop }));
const npsHtml = render(h(NpsSurvey, { onSubmit: noop }));
const helpCenterHtml = render(
  h(
    SiteProvider,
    { name: 'Atlas', links: { contact: '/contact' } },
    h(HelpCenterPage, {
      layout: false,
      onSearch: noop,
      categories: [
        { title: 'はじめに', description: '最初の設定。', href: '/help/start', count: 12, icon: h('svg') },
        { title: '請求', href: '/help/billing' },
      ],
      popular: [{ title: 'パスワードを忘れたとき', href: '/help/password' }],
    }),
  ),
);
const ticketListHtml = render(
  h(TicketListPage, {
    newHref: '/tickets/new',
    tickets: [
      { id: 't1', subject: '請求書の宛名を変えたい', href: '/tickets/t1', status: 'pending', updatedAt: '2026-10-23T00:12:00Z', number: '#1042', unread: true },
      { id: 't2', subject: 'メンバーを招待できない', href: '/tickets/t2', status: 'solved', updatedAt: '2026-10-20T00:12:00Z' },
    ],
  }),
);
const ticketDetailHtml = render(
  h(TicketDetailPage, {
    backHref: '/tickets',
    subject: '請求書の宛名を変えたい',
    status: 'open',
    number: '#1042',
    messages: [
      { id: 'm1', author: { name: '佐藤 あおい' }, at: '2026-10-22T00:12:00Z', body: '宛名を変えたいです。', attachments: [{ name: 'invoice.pdf', href: '/files/invoice.pdf', size: '120 KB' }] },
      { id: 'm2', author: { name: '森 はると', staff: true }, at: '2026-10-23T00:12:00Z', body: '設定の「請求」から変えられます。' },
    ],
    onReply: noop,
    onSolve: noop,
  }),
);
for (const [label, passed] of [
  [
    'ArticleFeedback renders the question as the name of a group with the two answers, and no comment field before an answer on the server',
    /<div class="g-helpful" role="group" aria-labelledby="([^"]+)"><p id="\1" class="g-helpful-question">/.test(helpfulHtml) &&
      (helpfulHtml.match(/<button /g) ?? []).length === 2 &&
      !helpfulHtml.includes('<textarea') &&
      !helpfulHtml.includes('data-state="done"'),
  ],
  [
    'NpsSurvey renders a fieldset named by the question, eleven unchecked radios, the end labels as its description and the optional reason on the server',
    npsHtml.startsWith('<form class="g-nps" noValidate="">') &&
      /<fieldset [^>]*aria-describedby="[^"]+"/.test(npsHtml) &&
      (npsHtml.match(/<input type="radio"/g) ?? []).length === 11 &&
      !/<input type="radio"[^>]* checked/.test(npsHtml) &&
      textOf(npsHtml.match(/<p class="g-help" [^>]*><span class="g-nps-ends">[\s\S]*?<\/p>/)?.[0] ?? '') === '0 まったく勧めない 10 強く勧める' &&
      npsHtml.includes('<textarea'),
  ],
  [
    'HelpCenterPage renders the h1, the search landmark, the categories as h3 links with counts, the popular articles and the contact section on the server',
    textOf(helpCenterHtml.match(/<h1[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? '') === 'ヘルプセンター' &&
      helpCenterHtml.includes('<form class="g-search-form" role="search" aria-label="ヘルプを検索">') &&
      /<h3 class="g-helpcenter-category-title"><a href="\/help\/start">/.test(helpCenterHtml) &&
      helpCenterHtml.includes('<span class="g-feature-icon" aria-hidden="true"><svg></svg></span>') &&
      helpCenterHtml.includes('<p class="g-helpcenter-category-count">12 件の記事</p>') &&
      /<ul class="g-helpcenter-links"><li><a href="\/help\/password">/.test(helpCenterHtml) &&
      /<section class="g-cta" aria-labelledby="[^"]+">/.test(helpCenterHtml) &&
      /<a href="\/contact" class="g-btn" data-variant="primary">/.test(helpCenterHtml),
  ],
  [
    'TicketListPage renders the h1, the link to a new request, a named list, the subject links and the status in words on the server',
    textOf(ticketListHtml.match(/<h1[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? '') === 'お問い合わせ' &&
      /<a href="\/tickets\/new" class="g-btn" data-variant="primary">/.test(ticketListHtml) &&
      ticketListHtml.includes('<ul class="g-ticket-list" role="list" aria-label="問い合わせの一覧">') &&
      /<p class="g-ticket-row-subject"><a href="\/tickets\/t1">/.test(ticketListHtml) &&
      ['新しい返信', '返信をお待ちしています', '解決済み'].every((word) => textOf(ticketListHtml).includes(word)) &&
      /<time dateTime="2026-10-23T00:12:00.000Z" title="[^"]+">/.test(ticketListHtml),
  ],
  [
    'TicketDetailPage renders the back link, the subject as h1, the status, each message as an article named by its author and time, the staff mark, the attachments and the reply field on the server',
    /<p class="g-ticket-back"><a href="\/tickets" class="g-auth-link">/.test(ticketDetailHtml) &&
      textOf(ticketDetailHtml.match(/<h1[^>]*>[\s\S]*?<\/h1>/)?.[0] ?? '') === '請求書の宛名を変えたい' &&
      textOf(ticketDetailHtml.match(/<p class="g-ticket-state">[\s\S]*?<\/p>/)?.[0] ?? '').replace(/\s/g, '') === '対応中#1042' &&
      ticketDetailHtml.includes('<ol class="g-ticket-messages" aria-label="やりとり">') &&
      (ticketDetailHtml.match(/<article class="g-ticket-message" aria-labelledby="[^" ]+-name [^" ]+-time">/g) ?? []).length === 2 &&
      (ticketDetailHtml.match(/>サポート</g) ?? []).length === 1 &&
      /<ul class="g-ticket-attachments" aria-label="添付ファイル"><li><a href="\/files\/invoice\.pdf">invoice\.pdf<\/a><span class="g-ticket-attachment-size">120 KB<\/span><\/li><\/ul>/.test(ticketDetailHtml) &&
      /<textarea [^>]*aria-label="返信を書く"/.test(ticketDetailHtml) &&
      textOf(ticketDetailHtml).includes('解決済みにする'),
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 画像の切り抜き（U-60）。サーバーでは絵の画素数が分からないので、枠も数値の欄も出さない。
const cropperHtml = render(h(ImageCropper, { label: '写真の切り抜き', src: '/photo.jpg', alt: '湖と山' }));
for (const [label, passed] of [
  [
    'ImageCropper renders a named group with the image, no frame and no number fields before the image is measured, and the toolbar on the server',
    // 先頭には、React が絵の先読み（link rel="preload"）を足す
    cropperHtml.includes('<div class="g-cropper" role="group" aria-label="写真の切り抜き"><div class="g-cropper-stage" data-loading="">') &&
      /<div class="g-cropper-stage" data-loading=""><img class="g-cropper-image" src="\/photo\.jpg" alt="湖と山" draggable="false"\/><\/div>/.test(cropperHtml) &&
      !cropperHtml.includes('g-cropper-frame') &&
      !cropperHtml.includes('g-cropper-fields') &&
      /<div [^>]*role="toolbar"[^>]*aria-label="切り抜きの操作"/.test(cropperHtml) &&
      ['左に 90 度回す', '右に 90 度回す', '左右に反転', '上下に反転'].every((name) => cropperHtml.includes(`aria-label="${name}"`)) &&
      textOf(cropperHtml).includes('リセット'),
  ],
  [
    'cropPixels and FULL_CROP work without a DOM, and importing renderImage does not touch the DOM on the server',
    JSON.stringify(cropPixels({ ...FULL_CROP, rotate: 90, x: 0.25, y: 0, width: 0.5, height: 1 }, 400, 200)) === '{"x":50,"y":0,"width":100,"height":400}' && typeof renderImage === 'function',
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 色の調整とフィルター（U-61〜U-64）。フィルターは SVG で置くので、サーバーの HTML でも、絵に色が掛かっている。
const adjustHtml = render(h(ImageAdjustPanel, { label: '色の調整', defaultValue: { brightness: 20, saturation: -60 } }));
const filterPickerHtml = render(h(ImageFilterPicker, { label: 'フィルター', src: '/photo.jpg', defaultValue: 'mono' }));
const previewHtml = render(h(ImagePreview, { src: '/photo.jpg', alt: '湖と山', adjustments: { brightness: 100 } }));
const plainPreviewHtml = render(h(ImagePreview, { src: '/photo.jpg', alt: '湖と山', adjustments: NO_ADJUSTMENTS }));
const histogramBins = (values) => Array.from({ length: 256 }, (_, level) => values[level] ?? 0);
const histogramHtml = render(
  h(ImageHistogram, {
    label: 'ヒストグラム',
    data: { red: histogramBins({}), green: histogramBins({}), blue: histogramBins({}), luma: histogramBins({ 10: 1, 100: 2, 200: 1 }), total: 4 },
  }),
);
for (const [label, passed] of [
  [
    'ImageAdjustPanel renders a named group with seven native range inputs filled from zero, signed value text and a reset button on the server',
    adjustHtml.startsWith('<div class="g-adjust" role="group" aria-label="色の調整">') &&
      (adjustHtml.match(/<input [^>]*type="range"/g) ?? []).length === 7 &&
      ['明るさ', 'コントラスト', '彩度', '色温度', '色かぶり', 'フェード', 'セピア'].every((name) => textOf(adjustHtml).includes(name)) &&
      adjustHtml.includes('aria-valuetext="+20"') &&
      adjustHtml.includes('aria-valuetext="-60"') &&
      adjustHtml.includes('--g-fill-start:50%;--g-fill-end:60%') &&
      adjustHtml.includes('--g-fill-start:20%;--g-fill-end:50%') &&
      textOf(adjustHtml).includes('リセット'),
  ],
  [
    'ImageFilterPicker renders a named radiogroup of seven native radios with decorative thumbnails, the chosen one checked, and no filter on "none" on the server',
    filterPickerHtml.includes('<div class="g-filters" role="radiogroup" aria-label="フィルター">') &&
      (filterPickerHtml.match(/<input [^>]*type="radio"/g) ?? []).length === 7 &&
      (filterPickerHtml.match(/<input [^>]*checked=""/g) ?? []).length === 1 &&
      /<input [^>]*checked=""[^>]*value="mono"|<input [^>]*value="mono"[^>]*checked=""/.test(filterPickerHtml) &&
      (filterPickerHtml.match(/<img class="g-filter-image" src="\/photo\.jpg" alt=""/g) ?? []).length === 7 &&
      // 「なし」のほかの 6 つに、フィルターを置く
      (filterPickerHtml.match(/<feColorMatrix /g) ?? []).length === 6 &&
      ['なし', 'ビビッド', 'ウォーム', 'クール', 'フェード', 'モノクロ', 'セピア'].every((name) => textOf(filterPickerHtml).includes(name)),
  ],
  [
    'ImagePreview renders the image with an sRGB color matrix filter bound by id, and no filter when nothing changes, on the server',
    previewHtml.includes('<div class="g-image-preview" data-loading="">') &&
      /<svg class="g-color-filter" aria-hidden="true" focusable="false"><filter id="([^"]+)" color-interpolation-filters="sRGB"[^>]*><feColorMatrix type="matrix" values="1\.5 0 0 0 0 0 1\.5 0 0 0 0 0 1\.5 0 0 0 0 0 1 0"><\/feColorMatrix><\/filter><\/svg>/.test(
        previewHtml,
      ) &&
      /<img class="g-image-preview-image" src="\/photo\.jpg" alt="湖と山" draggable="false" style="filter:url\(&quot;#[^&]+&quot;\)"\/>/.test(previewHtml) &&
      !plainPreviewHtml.includes('g-color-filter') &&
      !plainPreviewHtml.includes('filter:'),
  ],
  [
    'ImageHistogram renders a named image with one luma area and a summary of shadows, midtones and highlights on the server',
    /<div class="g-histogram" role="img" aria-label="ヒストグラム" aria-describedby="[^"]+">/.test(histogramHtml) &&
      (histogramHtml.match(/<path class="g-histogram-area" data-channel="luma"/g) ?? []).length === 1 &&
      histogramHtml.includes('暗い所 25%、中間 50%、明るい所 25%'),
  ],
  [
    'IMAGE_FILTERS, NO_ADJUSTMENTS and imageColorMatrix work without a DOM, and importing readImageHistogram does not touch the DOM on the server',
    IMAGE_FILTERS.length === 7 &&
      imageColorMatrix(NO_ADJUSTMENTS, IMAGE_FILTERS[0]) === null &&
      JSON.stringify(imageColorMatrix({ brightness: 100 })) === '[1.5,0,0,0,0,1.5,0,0,0,0,1.5,0]' &&
      typeof readImageHistogram === 'function',
  ],
]) {
  if (passed) ok(label);
  else fail(label);
}

// レイヤーの一覧とマスクのブラシ（U-65・U-66）。マスクの面は、絵が読めてから出す（サーバーでは出さない）。
const layersHtml = render(
  h(LayerPanel, {
    label: 'レイヤー',
    layers: [
      { id: 'top', name: '文字', opacity: 60 },
      { id: 'back', name: '背景', visible: false, locked: true, thumbnail: '/back.jpg' },
    ],
    defaultSelectedId: 'top',
    onLayersChange: () => undefined,
  }),
);
const maskHtml = render(h(MaskPainter, { label: 'マスク', src: '/photo.jpg', alt: '湖と山', defaultValue: [{ tool: 'brush', size: 0.08, points: [[0.2, 0.2]] }] }));
for (const [label, passed] of [
  [
    'LayerPanel renders an opacity slider for the chosen layer and a named list whose rows have select, name, visibility and lock with pressed states on the server',
    layersHtml.includes('<div class="g-layers"><div class="g-adjust-row">') &&
      /<input type="range" class="g-range" min="0" max="100" step="1" aria-labelledby="[^"]+" aria-valuetext="60%" value="60"\/>/.test(layersHtml) &&
      layersHtml.includes('<ol class="g-sortable-list" role="list" aria-label="レイヤー"') &&
      layersHtml.includes('<div class="g-layer" data-selected=""><button type="button" class="g-layer-select" aria-label="「文字」を選ぶ" aria-pressed="true"><span class="g-layer-thumb"></span></button>') &&
      layersHtml.includes(
        '<div class="g-layer" data-hidden=""><button type="button" class="g-layer-select" aria-label="「背景」を選ぶ" aria-pressed="false"><img class="g-layer-thumb" src="/back.jpg" alt="" draggable="false"/></button>',
      ) &&
      // 表示とロックは、押されているかで伝える（文字: 表示している・ロックしていない。背景: 隠している・ロックしている）
      layersHtml.includes('<button aria-pressed="true" type="button" class="g-iconbtn" data-size="sm" aria-label="「文字」を表示する">') &&
      layersHtml.includes('<button aria-pressed="false" type="button" class="g-iconbtn" data-size="sm" aria-label="「文字」をロックする">') &&
      layersHtml.includes('<button aria-pressed="false" type="button" class="g-iconbtn" data-size="sm" aria-label="「背景」を表示する">') &&
      layersHtml.includes('<button aria-pressed="true" type="button" class="g-iconbtn" data-size="sm" aria-label="「背景」をロックする">') &&
      // ロックしたレイヤーの名前は、ボタンにしない
      layersHtml.includes('<button type="button" class="g-inline-edit-view" aria-label="レイヤーの名前「文字」を編集">') &&
      (layersHtml.match(/class="g-inline-edit-view"/g) ?? []).length === 1 &&
      (layersHtml.match(/class="g-inline-edit-static"/g) ?? []).length === 1,
  ],
  [
    'MaskPainter renders a named group with the image, a named toolbar with pressed and unavailable tools, and the brush size slider, and no canvas or painting surface before the image loads, on the server',
    maskHtml.includes('<div class="g-mask" role="group" aria-label="マスク"><div class="g-mask-stage" data-loading=""><img class="g-mask-image" src="/photo.jpg" alt="湖と山" draggable="false"/></div>') &&
      !maskHtml.includes('g-mask-canvas') &&
      !maskHtml.includes('g-mask-surface') &&
      maskHtml.includes('<div role="toolbar" aria-label="マスクの操作" class="g-toolbar g-mask-tools"') &&
      maskHtml.includes('<button aria-pressed="true" type="button" class="g-iconbtn" aria-label="ブラシ">') &&
      maskHtml.includes('<button aria-pressed="false" type="button" class="g-iconbtn" aria-label="消しゴム">') &&
      // 初めの値は、元に戻す先を持たない（履歴は、この部品で引いた線から）
      maskHtml.includes('<button aria-disabled="true" type="button" class="g-iconbtn" aria-label="元に戻す">') &&
      maskHtml.includes('<button aria-disabled="true" type="button" class="g-iconbtn" aria-label="やり直す">') &&
      /<input type="range" class="g-range" min="1" max="40" step="1" aria-labelledby="[^"]+" aria-valuetext="8%" value="8"\/>/.test(maskHtml),
  ],
  ['Importing renderMask and flattenLayers does not touch the DOM on the server', typeof renderMask === 'function' && typeof flattenLayers === 'function'],
]) {
  if (passed) ok(label);
  else fail(label);
}

// 写真の編集（P-68）。サーバーでは絵の大きさが分からないので、枠も数値の欄も出さない。履歴は空で、道具は切り抜き
const photoEditorHtml = render(
  h(PhotoEditorPage, {
    title: '写真を編集',
    breadcrumbs: [{ label: '写真', href: '/photos' }, { label: '編集' }],
    src: '/photo.jpg',
    alt: '湖と山',
    onSave: () => undefined,
  }),
);
if (
  photoEditorHtml.includes('<div class="g-photo-editor"><div class="g-page-header">') &&
  photoEditorHtml.includes('<h1 class="g-page-header-title">') &&
  photoEditorHtml.includes('<button aria-disabled="true" type="button" class="g-iconbtn" aria-label="元に戻す">') &&
  photoEditorHtml.includes('<button aria-disabled="true" type="button" class="g-iconbtn" aria-label="やり直す">') &&
  photoEditorHtml.includes('<button type="button" class="g-btn" data-variant="primary">') &&
  photoEditorHtml.includes('<div role="tablist" aria-label="編集の道具" class="g-tablist">') &&
  (photoEditorHtml.match(/role="tab"/g) ?? []).length === 3 &&
  /<button type="button" role="tab" id="[^"]+-tab-crop" class="g-tab" aria-selected="true" tabindex="0">/.test(photoEditorHtml) &&
  photoEditorHtml.includes('<span class="g-sr-only" role="status"><span></span></span><div class="g-photo-editor-body" data-tool="crop"><div class="g-photo-editor-stage"><div role="radiogroup" aria-label="比率" class="g-segmented">') &&
  (photoEditorHtml.match(/class="g-segment-input"/g) ?? []).length === 4 &&
  /<input type="radio" class="g-segment-input" name="[^"]+" checked="" value="free"\/>/.test(photoEditorHtml) &&
  photoEditorHtml.includes('<div class="g-cropper" role="group" aria-label="切り抜き"><div class="g-cropper-stage" data-loading=""><img class="g-cropper-image" src="/photo.jpg" alt="湖と山" draggable="false"/></div>') &&
  !photoEditorHtml.includes('g-cropper-frame') &&
  !photoEditorHtml.includes('g-photo-editor-panel') &&
  !photoEditorHtml.includes('role="alert"')
) {
  ok('PhotoEditorPage renders the heading, unavailable undo and redo, save, the named tool tabs with crop chosen, the aspect choices and the cropper without a frame before the image loads, and no panel or alert, on the server');
} else {
  fail('PhotoEditorPage renders the heading, unavailable undo and redo, save, the named tool tabs with crop chosen, the aspect choices and the cropper without a frame before the image loads, and no panel or alert, on the server');
}

// 生成の待ち行列（U-67）。まとめは残りと失敗の数。進捗の線は、作っている行にだけ出す
const generationQueueHtml = renderToString(
  h(GenerationQueue, {
    items: [
      { id: 'a', name: '夜の港', detail: '4 枚', status: 'running', progress: 0.4 },
      { id: 'b', name: '朝の森', status: 'error', error: '混み合っています' },
    ],
    onCancel: () => undefined,
    onRetry: () => undefined,
    onRemove: () => undefined,
  }),
);
if (
  generationQueueHtml.startsWith('<div class="g-uploads" role="group" aria-label="生成の待ち行列" tabindex="-1"><p class="g-uploads-summary" role="status">') &&
  generationQueueHtml.replace(/<[^>]+>/g, '').startsWith('残り 1 件、1 件が失敗') &&
  (generationQueueHtml.match(/role="progressbar"/g) ?? []).length === 1 &&
  generationQueueHtml.includes('<span class="g-uploads-name">夜の港</span><span class="g-uploads-size">4 枚</span><span class="g-uploads-state">40%</span>') &&
  generationQueueHtml.includes('aria-valuenow="40"') &&
  generationQueueHtml.includes('aria-label="夜の港 の生成をやめる"') &&
  generationQueueHtml.includes('aria-label="朝の森 をもう一度生成"') &&
  generationQueueHtml.includes('aria-label="朝の森 を取り除く"') &&
  generationQueueHtml.includes('<li class="g-uploads-item" data-status="error">')
) {
  ok('GenerationQueue renders the remaining and failed counts in a status region, a named progress bar only for the running row, and buttons named after the row on the server');
} else {
  fail('GenerationQueue renders the remaining and failed counts in a status region, a named progress bar only for the running row, and buttons named after the row on the server');
}

// サムネイルの一覧（U-68）。onOpen があれば絵はボタン。無ければ、ただの絵
const thumbnailItems = [{ id: '1', src: '/a.png', alt: '夜の港', caption: 'シード 12' }];
const thumbnailButtonHtml = renderToString(h(ThumbnailGrid, { label: '結果', items: thumbnailItems, onOpen: () => undefined, fit: 'contain', ratio: 1.5 }));
const thumbnailPlainHtml = renderToString(h(ThumbnailGrid, { label: '結果', items: thumbnailItems }));
if (
  thumbnailButtonHtml.startsWith(
    '<ul class="g-thumbnails" aria-label="結果" data-fit="contain" style="--g-ratio:1.5" tabindex="-1"><li class="g-thumbnail"><button type="button" class="g-thumbnail-media"><img src="/a.png" alt="夜の港" loading="lazy" decoding="async"/></button><p class="g-thumbnail-caption">',
  ) &&
  thumbnailPlainHtml.includes('<li class="g-thumbnail"><span class="g-thumbnail-media"><img src="/a.png" alt="夜の港" loading="lazy" decoding="async"/></span>') &&
  !thumbnailPlainHtml.includes('<button')
) {
  ok('ThumbnailGrid renders a named list with lazy images, as buttons only when onOpen is given, on the server');
} else {
  fail('ThumbnailGrid renders a named list with lazy images, as buttons only when onOpen is given, on the server');
}

// 画像の生成（P-69）。待ち行列は空でも読み上げの領域を置く。結果が無ければ、空の状態。ビューアは閉じたまま
const generationHtml = render(
  h(GenerationStudioPage, {
    title: '画像を作る',
    sizes: [
      { id: 's', label: '正方形' },
      { id: 'w', label: '横長' },
    ],
    onGenerate: () => undefined,
    jobs: [],
    results: [],
  }),
);
if (
  generationHtml.includes('<div class="g-generation"><div class="g-page-header">') &&
  generationHtml.includes('<h1 class="g-page-header-title">') &&
  generationHtml.includes('<div class="g-generation-body"><form class="g-generation-form" aria-label="生成の設定" noValidate=""><div class="g-field">') &&
  /<textarea id="[^"]+" aria-required="true" rows="4" class="g-bare"><\/textarea>/.test(generationHtml) &&
  (generationHtml.match(/<fieldset class="g-field g-fieldset">/g) ?? []).length === 2 &&
  (generationHtml.match(/class="g-tile-input"/g) ?? []).length === 6 &&
  /<input type="radio" class="g-tile-input" id="[^"]+" name="[^"]+" checked="" value="s"\/>/.test(generationHtml) &&
  /<input type="radio" class="g-tile-input" id="[^"]+" name="[^"]+" checked="" value="1"\/>/.test(generationHtml) &&
  /<input type="number" id="[^"]+" class="g-bare" inputMode="decimal" min="0" step="1" placeholder="ランダム" aria-describedby="[^"]+-help" value=""\/>/.test(generationHtml) &&
  generationHtml.includes('<button type="submit" class="g-btn" data-variant="primary">') &&
  generationHtml.includes('<div class="g-generation-output"><div class="g-uploads" role="group" aria-label="生成の待ち行列" tabindex="-1"><p class="g-uploads-summary" role="status"></p></div><section class="g-generation-results" aria-labelledby="') &&
  /<h2 id="[^"]+" class="g-generation-heading">結果<\/h2><\/div><div class="g-empty">/.test(generationHtml) &&
  generationHtml.includes('<h3 class="g-empty-title">') &&
  !generationHtml.includes('g-thumbnails') &&
  !generationHtml.includes('g-generation-count') &&
  generationHtml.includes('<dialog id="') &&
  !/<dialog[^>]*\sopen/.test(generationHtml) &&
  !generationHtml.includes('role="alert"')
) {
  ok('GenerationStudioPage renders the heading, the named settings form with the prompt, size, count and seed, the empty queue with its status region and the empty results, a closed viewer and no error on the server');
} else {
  fail('GenerationStudioPage renders the heading, the named settings form with the prompt, size, count and seed, the empty queue with its status region and the empty results, a closed viewer and no error on the server');
}

// 描き直し（P-70）。サーバーでは絵の画素数が分からないので、塗る面はまだ無い（絵と道具だけ）。比較は出さない
const inpaintProps = {
  title: '描き直す',
  src: '/before.jpg',
  alt: '湖と山',
  width: 1200,
  height: 800,
  onGenerate: () => undefined,
  onAccept: () => undefined,
  onDiscard: () => undefined,
};
const inpaintHtml = render(h(InpaintPage, inpaintProps));
if (
  inpaintHtml.includes('<div class="g-inpaint"><div class="g-page-header">') &&
  inpaintHtml.includes('<div class="g-inpaint-body"><div class="g-inpaint-stage"><p class="g-inpaint-hint">') &&
  inpaintHtml.includes('<div class="g-mask" role="group" aria-label="描き直す範囲"><div class="g-mask-stage" data-loading=""><img class="g-mask-image" src="/before.jpg" alt="湖と山" draggable="false"/></div>') &&
  !inpaintHtml.includes('g-mask-surface') &&
  inpaintHtml.includes('<form class="g-inpaint-form" aria-label="描き直しの指示" noValidate=""><div class="g-field">') &&
  /<textarea id="[^"]+" aria-required="true" rows="4" class="g-bare"><\/textarea>/.test(inpaintHtml) &&
  inpaintHtml.includes('<button type="submit" class="g-btn" data-variant="primary">') &&
  !inpaintHtml.includes('g-inpaint-compare') &&
  !inpaintHtml.includes('role="alert"')
) {
  ok('InpaintPage renders the heading, the hint, the mask painter without a surface yet, the named form with a required prompt, no comparison and no error on the server');
} else {
  fail('InpaintPage renders the heading, the hint, the mask painter without a surface yet, the named form with a required prompt, no comparison and no error on the server');
}

// 描き直した絵があれば、塗る面とフォームの代わりに、前後の比較（形は絵の画素数から）と 2 つのボタン
const inpaintCompareHtml = render(h(InpaintPage, { ...inpaintProps, result: { src: '/after.jpg', alt: '湖と山。空に気球' } }));
if (
  /<section class="g-inpaint-compare" aria-labelledby="([^"]+)"><h2 id="\1" class="g-inpaint-heading" tabindex="-1">描き直しの前後<\/h2><div class="g-image-compare" role="group" aria-label="描き直しの前後" style="--g-compare-at:50%;--g-ratio:1200 \/ 800">/.test(inpaintCompareHtml) &&
  inpaintCompareHtml.includes('<img class="g-image-compare-image" src="/before.jpg" alt="湖と山" draggable="false"/>') &&
  inpaintCompareHtml.includes('<img class="g-image-compare-image" src="/after.jpg" alt="湖と山。空に気球" draggable="false"/>') &&
  inpaintCompareHtml.includes('<div class="g-inpaint-actions"><button type="button" class="g-btn" data-variant="primary">') &&
  (inpaintCompareHtml.match(/<button type="button" class="g-btn"/g) ?? []).length === 2 &&
  !inpaintCompareHtml.includes('g-mask') &&
  !inpaintCompareHtml.includes('<form') &&
  !inpaintCompareHtml.includes('role="alert"')
) {
  ok('InpaintPage with a result renders the comparison under a focusable heading, shaped by the pixel size, with two buttons and neither the mask painter nor the form');
} else {
  fail('InpaintPage with a result renders the comparison under a focusable heading, shaped by the pixel size, with two buttons and neither the mask painter nor the form');
}

// 波形（U-69）。山だけなら 1 枚の絵。操作も、範囲の印も出さない
const wavePeaks = [0.2, 0.8, 0];
const waveHtml = render(h(Waveform, { label: '音声', peaks: wavePeaks, duration: 12 }));
if (
  /^<div class="g-waveform" role="img" aria-label="音声" dir="ltr"><div class="g-waveform-stage"><svg class="g-waveform-peaks" viewBox="0 0 3 2" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path id="[^"]+" d="M0\.15 0\.8h0\.7v0\.4h-0\.7zM1\.15 0\.2h0\.7v1\.6h-0\.7zM2\.15 0\.98h0\.7v0\.04h-0\.7z"><\/path><\/svg><\/div><\/div>$/.test(waveHtml)
) {
  ok('Waveform with peaks alone renders one named picture with a bar per peak (a thin line where it is silent) and no control on the server');
} else {
  fail('Waveform with peaks alone renders one named picture with a bar per peak (a thin line where it is silent) and no control on the server');
}

// 再生位置と範囲を渡すと、位置は CSS の変数で、操作は「再生位置 → 始め → 終わり」の 3 本の range で出る
const waveFullHtml = render(h(Waveform, { label: '音声', peaks: wavePeaks, duration: 12, currentTime: 3, onSeek: () => undefined, selection: [3, 9] }));
if (
  waveFullHtml.startsWith('<div class="g-waveform" role="group" aria-label="音声" dir="ltr" data-range=""><div class="g-waveform-stage" style="--g-wave-at:25%;--g-wave-start:25%;--g-wave-end:75%">') &&
  /<path id="([^"]+)" d="[^"]+"><\/path><\/svg><svg class="g-waveform-peaks g-waveform-played" viewBox="0 0 3 2" preserveAspectRatio="none" aria-hidden="true" focusable="false"><use href="#\1"><\/use><\/svg><span class="g-waveform-playhead" aria-hidden="true"><\/span><span class="g-waveform-region" aria-hidden="true"><\/span>/.test(waveFullHtml) &&
  waveFullHtml.includes(
    '<input type="range" class="g-waveform-seek" min="0" max="12" step="0.1" aria-label="再生位置" aria-valuetext="12 秒のうち 3 秒" value="3"/><div class="g-waveform-selection"><input type="range" class="g-range" min="0" max="12" step="0.1" aria-label="範囲の始め" aria-valuetext="3 秒" value="3"/><input type="range" class="g-range" min="0" max="12" step="0.1" aria-label="範囲の終わり" aria-valuetext="9 秒" value="9"/></div></div>',
  ) &&
  /<p class="g-waveform-times" aria-hidden="true">0:03\.0(<!-- -->)? – (<!-- -->)?0:09\.0<\/p><\/div>$/.test(waveFullHtml)
) {
  ok('Waveform with a position and a selection renders a group whose stage carries the three positions, the played copy, and three ranges in the order seek, start, end with spoken times on the server');
} else {
  fail('Waveform with a position and a selection renders a group whose stage carries the three positions, the played copy, and three ranges in the order seek, start, end with spoken times on the server');
}

// 複数トラックのタイムライン（U-70）。操作を渡さなければ、クリップはボタンにせず、窓を Tab の止まり先にする
const timelineTracks = [
  { id: 'video', title: '映像', clips: [{ id: 'a', title: '冒頭', start: 0, duration: 4 }] },
  { id: 'music', title: '音楽', locked: true, clips: [{ id: 'b', title: 'BGM', start: 2, duration: 6 }] },
];
const timelineHtml = render(h(MediaTimeline, { label: '編集', tracks: timelineTracks, duration: 10 }));
if (
  timelineHtml.startsWith('<div class="g-media-timeline" role="group" aria-label="編集"><div role="toolbar" aria-label="タイムラインの操作" class="g-toolbar g-media-timeline-bar"') &&
  timelineHtml.includes('<div class="g-media-timeline-heads" aria-hidden="true"><span class="g-media-timeline-head">映像</span><span class="g-media-timeline-head">音楽</span></div>') &&
  timelineHtml.includes('<div class="g-media-timeline-scroll g-scroll-viewport" dir="ltr" role="group" aria-label="編集" tabindex="0"><div class="g-media-timeline-lanes"><div class="g-media-timeline-stage" style="--g-tl-width:400px;--g-tl-tick:80px">') &&
  timelineHtml.includes('<span class="g-media-timeline-tick g-media-timeline-tick-end" aria-hidden="true" style="--g-clip-start:100%">0:10</span></div>') &&
  timelineHtml.includes(
    '<ol class="g-media-timeline-lane" role="list" aria-label="映像"><li><div class="g-media-timeline-clip" style="--g-clip-start:0%;--g-clip-size:40%" data-clip="a"><span class="g-media-timeline-clip-title">冒頭</span><span class="g-sr-only">0 秒〜4 秒</span></div></li></ol>',
  ) &&
  !/<button[^>]*g-media-timeline-clip|type="range"|g-media-timeline-playhead|g-media-timeline-time/.test(timelineHtml)
) {
  ok('MediaTimeline with tracks alone renders a named group with one named list per track, clips placed by their share of the length, a focusable window, and no clip button, range or playhead on the server');
} else {
  fail('MediaTimeline with tracks alone renders a named group with one named list per track, clips placed by their share of the length, a focusable window, and no clip button, range or playhead on the server');
}

// 操作を渡すと、クリップは押せるボタン、目盛りの帯は再生位置の range になり、選んだクリップに両端の摘みが出る
const noopTimeline = () => undefined;
const timelineFullHtml = render(
  h(MediaTimeline, { label: '編集', tracks: timelineTracks, duration: 10, currentTime: 2, onSeek: noopTimeline, selectedId: 'a', onSelect: noopTimeline, onClipChange: noopTimeline, onClipSplit: noopTimeline }),
);
if (
  /<button type="button" class="g-btn" data-variant="tertiary" data-size="sm"><span class="g-btn-body"><svg [^>]*>.*?<\/svg><span class="g-btn-label"><span class="g-phrase">再生位置で<wbr aria-hidden="true"\/>分割<\/span><\/span><\/span><\/button><span class="g-media-timeline-time" aria-hidden="true">0:02\.0(<!-- -->)? \/ (<!-- -->)?0:10\.0<\/span>/.test(
    timelineFullHtml,
  ) &&
  timelineFullHtml.includes('<div class="g-media-timeline-scroll g-scroll-viewport" dir="ltr"><div class="g-media-timeline-lanes"><div class="g-media-timeline-stage" style="--g-tl-width:400px;--g-tl-tick:80px;--g-tl-at:20%">') &&
  timelineFullHtml.includes('<input type="range" class="g-media-timeline-seek" min="0" max="10" step="0.1" aria-label="再生位置" aria-valuetext="10 秒のうち 2 秒" value="2"/></div>') &&
  /<li><button type="button" class="g-media-timeline-clip" style="--g-clip-start:0%;--g-clip-size:40%" data-clip="a" aria-label="冒頭、0 秒〜4 秒" aria-pressed="true" aria-describedby="([^"]+)" data-movable=""><span class="g-media-timeline-clip-title" aria-hidden="true">冒頭<\/span><\/button><div class="g-media-timeline-trim" style="--g-tl-clip:160px"><input type="range" class="g-range" min="0" max="10" step="0\.1" aria-label="範囲の始め" aria-valuetext="0 秒" value="0"\/><input type="range" class="g-range" min="0" max="10" step="0\.1" aria-label="範囲の終わり" aria-valuetext="4 秒" value="4"\/><\/div><\/li>.*<span id="\1" hidden="">[^<]+<\/span><span class="g-sr-only" role="status"><span><\/span><\/span><\/div>$/.test(
    timelineFullHtml,
  ) &&
  timelineFullHtml.includes('data-clip="b" aria-label="BGM、2 秒〜8 秒" aria-pressed="false"><span class="g-media-timeline-clip-title" aria-hidden="true">BGM</span></button></li></ol><span class="g-media-timeline-playhead" aria-hidden="true"></span>')
) {
  ok('MediaTimeline with every handler renders pressable clips, a seek range over the ruler, trim ranges on the selected clip only, the split button, and the hint the movable clip points at on the server');
} else {
  fail('MediaTimeline with every handler renders pressable clips, a seek range over the ruler, trim ranges on the selected clip only, the split button, and the hint the movable clip points at on the server');
}

// クリップの削除（U-76）。選んだクリップに鍵が掛かっていれば、ボタンは押せない。消せるクリップだけが、キーの説明を指す（掴める印は付かない）
const timelineRemoveHtml = render(h(MediaTimeline, { label: '編集', tracks: timelineTracks, duration: 10, selectedId: 'b', onSelect: noopTimeline, onClipRemove: noopTimeline }));
const removeHint = /data-clip="a" aria-label="冒頭、0 秒〜4 秒" aria-pressed="false" aria-describedby="([^"]+)"><span/.exec(timelineRemoveHtml)?.[1];
if (
  removeHint !== undefined &&
  /<button aria-disabled="true" type="button" class="g-btn" data-variant="tertiary" data-size="sm" data-gated=""><span class="g-btn-body"><svg [^>]*>.*?<\/svg><span class="g-btn-label"><span class="g-phrase">クリップを<wbr aria-hidden="true"\/>削除<\/span><\/span><\/span><\/button><\/div>/.test(timelineRemoveHtml) &&
  timelineRemoveHtml.includes('data-clip="b" aria-label="BGM、2 秒〜8 秒" aria-pressed="true"><span') &&
  timelineRemoveHtml.includes(`<span id="${removeHint}" hidden="">Delete キーで削除できます</span>`) &&
  !timelineRemoveHtml.includes('data-movable') &&
  !timelineHtml.includes('クリップを')
) {
  ok('MediaTimeline with onClipRemove renders the remove button, unavailable while the selected clip is locked, and the key hint only removable clips point at on the server');
} else {
  fail('MediaTimeline with onClipRemove renders the remove button, unavailable while the selected clip is locked, and the key hint only removable clips point at on the server');
}

// タイムラインのマーカー（U-74）。目盛りとトラックの間に、時間の順の一覧を出す。操作を渡さなければ、札はボタンにしない
const timelineMarkers = [
  { id: 'm2', time: 9.5, title: '終わり', color: '#b3261e' },
  { id: 'm1', time: 2, title: '本編' },
];
const markersHtml = render(h(MediaTimeline, { label: '編集', tracks: timelineTracks, duration: 10, markers: timelineMarkers }));
if (
  markersHtml.includes('<div class="g-media-timeline-heads" aria-hidden="true"><span class="g-media-timeline-head g-media-timeline-head-marks">マーカー</span><span class="g-media-timeline-head">映像</span>') &&
  markersHtml.includes(
    '</div><ol class="g-media-timeline-marks" role="list" aria-label="マーカー"><li><div class="g-media-timeline-mark" style="--g-clip-start:20%;--g-mark-room:298px" data-marker="m1">本編<span class="g-sr-only">2 秒</span></div></li><li><div class="g-media-timeline-mark g-media-timeline-mark-end" style="--g-clip-start:95%;--g-mark-color:#b3261e" data-marker="m2">終わり<span class="g-sr-only">9.5 秒</span></div></li></ol><ol class="g-media-timeline-lane" role="list" aria-label="映像">',
  ) &&
  markersHtml.includes('<span class="g-media-timeline-mark-line" aria-hidden="true" style="--g-clip-start:20%"></span><span class="g-media-timeline-mark-line" aria-hidden="true" style="--g-clip-start:95%;--g-mark-color:#b3261e"></span></div>') &&
  markersHtml.includes('<div class="g-media-timeline-scroll g-scroll-viewport" dir="ltr" role="group" aria-label="編集" tabindex="0">') &&
  !markersHtml.includes('マーカーを')
) {
  ok('MediaTimeline with markers alone renders a named marker list between the ruler and the tracks in time order, flags that are not buttons, one line per marker, and no add button on the server');
} else {
  fail('MediaTimeline with markers alone renders a named marker list between the ruler and the tracks in time order, flags that are not buttons, one line per marker, and no add button on the server');
}

// 操作を渡すと、札は名前と時間を読むボタンになり、動かし方の説明を指す。「マーカーを付ける」のボタンが出る
const markersFullHtml = render(
  h(MediaTimeline, { label: '編集', tracks: timelineTracks, duration: 10, currentTime: 2, markers: timelineMarkers, onMarkerSelect: noopTimeline, onMarkerChange: noopTimeline, onMarkerAdd: noopTimeline }),
);
const markerHint = /<button type="button" class="g-media-timeline-mark" style="--g-clip-start:20%;--g-mark-room:298px" data-marker="m1" aria-label="本編、2 秒" aria-describedby="([^"]+)">本編<\/button>/.exec(markersFullHtml)?.[1];
if (
  markerHint !== undefined &&
  markersFullHtml.includes(`data-marker="m2" aria-label="終わり、9.5 秒" aria-describedby="${markerHint}">終わり</button></li></ol>`) &&
  markersFullHtml.includes(`<span id="${markerHint}" hidden="">Alt と左右の矢印キーで動かせます</span><span class="g-sr-only" role="status"><span></span></span></div>`) &&
  /<button type="button" class="g-btn" data-variant="tertiary" data-size="sm"><span class="g-btn-body"><svg [^>]*>.*?<\/svg><span class="g-btn-label"><span class="g-phrase">マーカーを<wbr aria-hidden="true"\/>付ける<\/span><\/span><\/span><\/button>/.test(markersFullHtml) &&
  // ボタンがあるので、窓は止まり先にしない
  markersFullHtml.includes('<div class="g-media-timeline-scroll g-scroll-viewport" dir="ltr"><div class="g-media-timeline-lanes">')
) {
  ok('MediaTimeline with marker handlers renders flags as buttons named by title and time that point at the move hint, the add button, and no extra tab stop on the window on the server');
} else {
  fail('MediaTimeline with marker handlers renders flags as buttons named by title and time that point at the move hint, the add button, and no extra tab stop on the window on the server');
}

// ミキサー（U-71）。値を渡した操作だけが出る。音量は縦の range、パンは 0 を中心に塗る range、ミュートとソロは押したままになるボタン
const mixerHtml = render(
  h(Mixer, {
    label: 'ミキサー',
    channels: [
      { id: 'voice', title: '声', volume: 0.8, pan: -0.3, muted: false, solo: true, level: 0.5 },
      { id: 'master', title: '全体', volume: 1, level: [1.2, 0] },
    ],
    onChannelsChange: () => undefined,
  }),
);
if (
  /^<div class="g-mixer" role="group" aria-label="ミキサー"><div class="g-scroll" data-orientation="horizontal"><div class="g-scroll-viewport g-mixer-strips"><div class="g-mixer-strip" role="group" aria-labelledby="([^"]+)"><span id="\1" class="g-mixer-title">声<\/span>/.test(mixerHtml) &&
  mixerHtml.includes(
    '<div class="g-mixer-pan"><span class="g-mixer-caption" aria-hidden="true">パン</span><div dir="ltr"><div class="g-slider"><div class="g-slider-track" style="--g-fill-start:35%;--g-fill-end:50%"><input type="range" class="g-range" min="-1" max="1" step="0.05" aria-label="パン" aria-valuetext="左 30%" value="-0.3"/></div></div></div></div>',
  ) &&
  mixerHtml.includes(
    '<div class="g-mixer-fader"><div class="g-slider" data-orientation="vertical"><div class="g-slider-track" style="--g-fill-start:0%;--g-fill-end:80%"><input type="range" class="g-range" min="0" max="1" step="0.01" aria-label="音量" aria-orientation="vertical" aria-valuetext="80%" value="0.8"/></div></div><div class="g-level" role="meter" aria-label="レベル" aria-valuemin="-60" aria-valuemax="0" aria-valuenow="-6" aria-valuetext="-6 dB" data-orientation="vertical"><span class="g-level-bar" style="--g-level:0.8997"></span></div></div><span class="g-mixer-value" aria-hidden="true">80%</span>',
  ) &&
  mixerHtml.includes(
    '<div class="g-mixer-toggles"><button aria-pressed="false" type="button" class="g-btn" data-variant="secondary" data-size="sm" data-block=""><span class="g-btn-body"><span class="g-btn-label"><span class="g-phrase">ミュート</span></span></span></button><button aria-pressed="true" type="button" class="g-btn" data-variant="secondary" data-size="sm" data-block=""><span class="g-btn-body"><span class="g-btn-label"><span class="g-phrase">ソロ</span></span></span></button></div>',
  ) &&
  // 全体は、音量とメーターだけ（パンとボタンは無い）。左だけが割れている
  /<span id="[^"]+" class="g-mixer-title">全体<\/span><div class="g-mixer-fader">/.test(mixerHtml) &&
  mixerHtml.includes(
    'aria-valuenow="0" aria-valuetext="音割れ" data-orientation="vertical" data-over=""><span class="g-level-bar" data-over="" style="--g-level:1"></span><span class="g-level-bar" style="--g-level:0"></span></div></div><span class="g-mixer-value" aria-hidden="true">100%</span></div></div>',
  ) &&
  (mixerHtml.match(/g-mixer-pan/g) ?? []).length === 1 &&
  (mixerHtml.match(/<button/g) ?? []).length === 2
) {
  ok('Mixer renders a named group per channel with only the controls each channel has values for: a vertical volume range, a pan range filled from the centre, pressed-state mute and solo buttons, and a meter on the server');
} else {
  fail('Mixer renders a named group per channel with only the controls each channel has values for: a vertical volume range, a pan range filled from the centre, pressed-state mute and solo buttons, and a meter on the server');
}

// レベルメーター（U-72）。振れを dB に直して読む。既定は横
const levelHtml = render(h(LevelMeter, { label: 'レベル', level: 0.25 }));
if (
  levelHtml ===
  '<div class="g-level" role="meter" aria-label="レベル" aria-valuemin="-60" aria-valuemax="0" aria-valuenow="-12" aria-valuetext="-12 dB" data-orientation="horizontal"><span class="g-level-bar" style="--g-level:0.7993"></span></div>'
) {
  ok('LevelMeter renders a named meter that reads the amplitude in dB and sizes the bar on the dB scale on the server');
} else {
  fail('LevelMeter renders a named meter that reads the amplitude in dB and sizes the bar on the dB scale on the server');
}

// 縦のスライダー（I-10）。器に縦の印、range に aria-orientation が付く
const verticalHtml = render(h(Modal.Slider, { 'aria-label': '音量', orientation: 'vertical', defaultValue: 30 }));
if (
  verticalHtml ===
  '<div class="g-slider" data-orientation="vertical"><div class="g-slider-track" style="--g-fill-start:0%;--g-fill-end:30%"><input type="range" class="g-range" min="0" max="100" step="1" aria-label="音量" aria-orientation="vertical" value="30"/></div></div>'
) {
  ok('Modal.Slider with orientation="vertical" marks the root and the native range as vertical on the server');
} else {
  fail('Modal.Slider with orientation="vertical" marks the root and the native range as vertical on the server');
}

// 字幕の編集（U-73）。行ごとの名前のあるまとまりに、ラベルの付いた欄が並ぶ。いま出ている行に印、終了が開始より前の行に誤りの印と説明
const captionCues = [
  { id: 'c1', start: 0.5, end: 3, text: 'こんにちは' },
  { id: 'c2', start: 2, end: 1, text: '' },
];
const captionsHtml = render(h(CaptionEditor, { label: '字幕', cues: captionCues, currentTime: 1, onSeek: () => undefined, onCuesChange: () => undefined }));
if (
  /^<div class="g-captions" role="group" aria-label="字幕"><ol class="g-captions-list"><li><div class="g-caption" role="group" aria-label="字幕 1" aria-current="true"><span class="g-caption-index" aria-hidden="true">1<\/span><div class="g-caption-field"><label class="g-caption-label" for="([^"]+)-0-start">開始<\/label><div class="g-input g-caption-time"><input id="\1-0-start" autoComplete="off" class="g-bare" value="0:00\.5"\/><\/div><\/div>/.test(
    captionsHtml,
  ) &&
  /<label class="g-caption-label" for="([^"]+)">本文<\/label><div class="g-textarea"><textarea id="\1" rows="2" class="g-bare">こんにちは<\/textarea>/.test(captionsHtml) &&
  // 2 行目は、いまの行ではなく、2 つの時間の欄が誤りで、行の下の知らせを説明にする
  /<div class="g-caption" role="group" aria-label="字幕 2"><span class="g-caption-index" aria-hidden="true">2<\/span>/.test(captionsHtml) &&
  /<input id="[^"]+-1-start" autoComplete="off" aria-invalid="true" aria-describedby="([^"]+)" class="g-bare" value="0:02\.0"\/>.*<input id="[^"]+-1-end" autoComplete="off" aria-invalid="true" aria-describedby="\1" class="g-bare" value="0:01\.0"\/>.*<p id="\1" class="g-error g-caption-note">終了は、開始より後にしてください<\/p>/.test(
    captionsHtml,
  ) &&
  (captionsHtml.match(/aria-current/g) ?? []).length === 1 &&
  (captionsHtml.match(/ここへ<wbr aria-hidden="true"\/>移動/g) ?? []).length === 2 &&
  captionsHtml.endsWith('字幕を<wbr aria-hidden="true"/>足す</span></span></span></button></div><span class="g-sr-only" role="status"><span></span></span></div>')
) {
  ok('CaptionEditor renders a named group per row with labelled start, end and text fields, marks the row at the current time, and ties the error note to both time fields on the server');
} else {
  fail('CaptionEditor renders a named group per row with labelled start, end and text fields, marks the row at the current time, and ties the error note to both time fields on the server');
}

const noCaptionsHtml = render(h(CaptionEditor, { label: '字幕', cues: [], onCuesChange: () => undefined }));
if (noCaptionsHtml.startsWith('<div class="g-captions" role="group" aria-label="字幕"><p class="g-help">字幕はまだありません</p><div><button type="button" class="g-btn" data-variant="secondary">') && !noCaptionsHtml.includes('<ol')) {
  ok('CaptionEditor without rows says so and keeps the add button on the server');
} else {
  fail('CaptionEditor without rows says so and keeps the add button on the server');
}

// 字幕のファイル。Node の上でも読み書きできる（DOM に触れない）
const captionFile = formatCaptions(captionCues.slice(0, 1), 'srt');
if (
  captionFile === '1\n00:00:00,500 --> 00:00:03,000\nこんにちは\n' &&
  JSON.stringify(parseCaptions(captionFile)) === JSON.stringify(captionCues.slice(0, 1)) &&
  formatCaptions(captionCues) === 'WEBVTT\n\n00:00:00.500 --> 00:00:03.000\nこんにちは\n'
) {
  ok('formatCaptions writes SRT and WebVTT (dropping the row without text) and parseCaptions reads it back without a DOM');
} else {
  fail('formatCaptions writes SRT and WebVTT (dropping the row without text) and parseCaptions reads it back without a DOM');
}

// クリップの波形（U-77）。山を渡したクリップにだけ、名前の後ろに、飾りの絵を描く（置き場所は書かない）
const waveClipHtml = render(
  h(MediaTimeline, {
    label: '収録',
    duration: 10,
    tracks: [
      {
        id: 'voice',
        title: '語り',
        clips: [
          { id: 'w', title: '前半', start: 0, duration: 4, peaks: [0, 0.5, 1] },
          { id: 'q', title: '後半', start: 5, duration: 4 },
        ],
      },
    ],
  }),
);
if (
  waveClipHtml.includes(
    '<span class="g-media-timeline-clip-title">前半</span><svg class="g-media-timeline-wave" viewBox="0 0 3 2" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0.15 0.98h0.7v0.04h-0.7zM1.15 0.5h0.7v1h-0.7zM2.15 0h0.7v2h-0.7z"></path></svg>',
  ) &&
  (waveClipHtml.match(/g-media-timeline-wave/g) ?? []).length === 1
) {
  ok('MediaTimeline draws a decorative waveform after the name only in the clip that has peaks on the server');
} else {
  fail('MediaTimeline draws a decorative waveform after the name only in the clip that has peaks on the server');
}

// 動画の編集（P-71）。試写・素材と字幕のタブ・タイムライン（字幕の行が先頭）・選んだ物を直す所。字幕のトラックは、サーバーでは足さない
const videoEditorHtml = render(
  h(VideoEditorPage, {
    title: '紹介の動画',
    src: '/sample.mp4',
    duration: 30,
    media: [{ id: 'sea', title: '海', duration: 8, group: 'video' }],
    defaultValue: {
      tracks: [
        { id: 'video', title: '映像', group: 'video', clips: [{ id: 'a', title: '冒頭', start: 0, duration: 4, mediaId: 'sea', offset: 1 }] },
        { id: 'music', title: '音楽', group: 'audio', clips: [{ id: 'b', title: 'BGM', start: 2, duration: 6 }] },
      ],
      captions: [{ id: 'c1', start: 1, end: 3, text: 'こんにちは' }],
      markers: [{ id: 'marker-1', time: 5, title: '章 1' }],
    },
    onSave: () => undefined,
  }),
);
if (
  videoEditorHtml.includes('<div class="g-video-editor"><div class="g-page-header">') &&
  videoEditorHtml.includes('<div class="g-video-editor-body"><div class="g-player g-video-editor-preview" data-kind="video" role="group" aria-label="試写">') &&
  videoEditorHtml.includes('<video class="g-player-video" src="/sample.mp4" preload="metadata" playsInline="">') &&
  !videoEditorHtml.includes('<track') &&
  videoEditorHtml.includes('<div class="g-scroll g-video-editor-panel" data-orientation="vertical"><div class="g-scroll-viewport g-video-editor-panel-body">') &&
  (videoEditorHtml.match(/role="tab"/g) ?? []).length === 2 &&
  videoEditorHtml.includes('<button aria-label="「海」をタイムラインに足す" type="button" class="g-btn" data-variant="secondary" data-size="sm">') &&
  (videoEditorHtml.match(/<ol class="g-media-timeline-lane" role="list" aria-label="(字幕|映像|音楽)">/g) ?? []).join('|') ===
    ['字幕', '映像', '音楽'].map((name) => `<ol class="g-media-timeline-lane" role="list" aria-label="${name}">`).join('|') &&
  videoEditorHtml.includes('data-clip="caption:c1" aria-label="こんにちは、1 秒〜3 秒"') &&
  videoEditorHtml.includes('data-marker="marker-1" aria-label="章 1、5 秒"') &&
  /<div class="g-edit-inspector" role="group" aria-labelledby="([^"]+)" tabindex="-1"><h2 id="\1" class="g-edit-heading">選んでいる物<\/h2><p class="g-edit-hint">/.test(videoEditorHtml) &&
  !videoEditorHtml.includes('role="alert"')
) {
  ok('VideoEditorPage renders the preview, the media and captions tabs, the timeline with the caption lane first, the marker and the empty inspector, without a text track or an error on the server');
} else {
  fail('VideoEditorPage renders the preview, the media and captions tabs, the timeline with the caption lane first, the marker and the empty inspector, without a text track or an error on the server');
}

// 音の編集（P-72）。再生の操作・タイムライン・ミキサー（トラックと全体）・素材の一覧・選んだ物を直す所。メーターは、渡した全体にだけ
const audioEditorHtml = render(
  h(AudioEditorPage, {
    title: '番組の音',
    duration: 30,
    media: [{ id: 'rain', title: '雨の音', duration: 8, peaks: [0, 0.5, 1, 0.5] }],
    defaultValue: {
      tracks: [{ id: 'voice', title: '語り', volume: 0.8, pan: 0, muted: false, solo: false, clips: [{ id: 'a', title: '前口上', start: 0, duration: 4, mediaId: 'rain', offset: 2 }] }],
      markers: [{ id: 'marker-1', time: 5, title: 'サビ' }],
      volume: 0.9,
    },
    levels: { master: [0.5, 0.25] },
    onPlayingChange: () => undefined,
    onSave: () => undefined,
  }),
);
if (
  audioEditorHtml.includes('<div class="g-audio-editor"><div class="g-page-header">') &&
  audioEditorHtml.includes('<div class="g-audio-editor-transport" role="group" aria-label="再生の操作">') &&
  audioEditorHtml.includes('<ol class="g-media-timeline-lane" role="list" aria-label="語り">') &&
  audioEditorHtml.includes('data-clip="a" aria-label="前口上、0 秒〜4 秒"') &&
  (audioEditorHtml.match(/<svg class="g-media-timeline-wave"/g) ?? []).length === 1 &&
  audioEditorHtml.includes('data-marker="marker-1" aria-label="サビ、5 秒"') &&
  (audioEditorHtml.match(/<div class="g-mixer-strip" role="group"/g) ?? []).length === 2 &&
  (audioEditorHtml.match(/role="meter"/g) ?? []).length === 1 &&
  /<div class="g-audio-editor-side"><section class="g-audio-editor-bin" aria-labelledby="([^"]+)"><h2 id="\1" class="g-edit-heading">素材<\/h2>/.test(audioEditorHtml) &&
  audioEditorHtml.includes('<button aria-label="「雨の音」をタイムラインに足す" type="button" class="g-btn" data-variant="secondary" data-size="sm">') &&
  /<div class="g-edit-inspector" role="group" aria-labelledby="([^"]+)" tabindex="-1"><h2 id="\1" class="g-edit-heading">選んでいる物<\/h2><p class="g-edit-hint">/.test(audioEditorHtml) &&
  !audioEditorHtml.includes('role="alert"')
) {
  ok('AudioEditorPage renders the transport, the timeline with the clip waveform and the marker, the mixer with the tracks and the master, a meter only for the level that was passed, the media list and the empty inspector on the server');
} else {
  fail('AudioEditorPage renders the transport, the timeline with the clip waveform and the marker, the mixer with the tracks and the master, a meter only for the level that was passed, the media list and the empty inspector on the server');
}

// QR コード（U-78）。サーバーでも、名前のある絵と、白の地・黒のセルを描く。入らない値では、何も描かない
const qrHtml = render(h(QrCode, { value: 'gassan', label: '月山の QR コード' }));
if (
  qrHtml.startsWith('<svg class="g-qr" role="img" aria-label="月山の QR コード" viewBox="0 0 29 29" shape-rendering="crispEdges" style="--g-qr-size:200px">') &&
  qrHtml.includes('<path fill="#fff" d="M0 0h29v29h-29z"></path><path fill="#000" d="M4 4h7v1h-7zM13 4h3v1h-3zM18 4h7v1h-7z') &&
  render(h(QrCode, { value: 'a'.repeat(3000), label: '月山の QR コード' })) === '' &&
  qrMatrix('gassan')?.length === 21
) {
  ok('QrCode renders a named image with a white plate and black cells on the server, and nothing for a value that does not fit');
} else {
  fail('QrCode renders a named image with a white plate and black cells on the server, and nothing for a value that does not fit');
}

// 2 段階認証の登録（P-73）。サーバーでも、手順・QR コード・鍵・コードの欄を描く。バックアップコードは、確かめる前には出さない
const twoFactorSetupHtml = render(
  h(
    SiteProvider,
    { name: 'Atlas', links: { home: '/' } },
    h(TwoFactorSetupPage, {
      uri: 'otpauth://totp/Atlas:sato%40example.com?secret=JBSWY3DPEHPK3PXP&issuer=Atlas',
      secret: 'JBSWY3DPEHPK3PXP',
      backupCodes: ['7k2m-9qxd', 'p4vn-c8ht'],
      cancelHref: '/settings',
      onSubmit: () => undefined,
    }),
  ),
);
if (
  twoFactorSetupHtml.includes('<ol class="g-auth-steps"><li>') &&
  twoFactorSetupHtml.includes('<svg class="g-qr g-auth-qr" role="img" aria-label="認証アプリに登録する QR コード"') &&
  twoFactorSetupHtml.includes('style="--g-qr-size:176px"') &&
  twoFactorSetupHtml.includes('<a href="otpauth://totp/Atlas:sato%40example.com?secret=JBSWY3DPEHPK3PXP&amp;issuer=Atlas" class="g-auth-link">') &&
  twoFactorSetupHtml.includes('<code>JBSW Y3DP EHPK 3PXP</code>') &&
  twoFactorSetupHtml.includes('autoComplete="one-time-code"') &&
  twoFactorSetupHtml.includes('href="/settings"') &&
  !twoFactorSetupHtml.includes('7k2m-9qxd')
) {
  ok('TwoFactorSetupPage renders the two steps, the QR code, the grouped key and the code field on the server, and keeps the backup codes back until the code is verified');
} else {
  fail('TwoFactorSetupPage renders the two steps, the QR code, the grouped key and the code field on the server, and keeps the backup codes back until the code is verified');
}

// 請求書（P-74）。サーバーでも、番号と日付・請求先と請求元（登録番号）・明細・税率ごとの合計を描く。金額は渡した値のまま
const invoiceHtml = render(
  h(
    SiteProvider,
    { name: 'Atlas', links: { home: '/' }, timeZone: 'Asia/Tokyo' },
    h(InvoicePage, {
      number: 'INV-2026-012',
      issuedAt: '2026-12-01',
      issuer: { name: '株式会社アトラス', registrationNumber: 'T1234567890123' },
      recipient: { name: '株式会社サンプル 御中' },
      items: [
        { name: 'プロプラン', quantity: 1, unitPrice: 9000, taxRate: 10 },
        { name: 'お茶', quantity: 24, unitPrice: 100, taxRate: 8, reduced: true },
      ],
      taxes: [
        { rate: 10, taxable: 9000, tax: 899 },
        { rate: 8, reduced: true, taxable: 2400, tax: 192 },
      ],
      total: 12491,
    }),
  ),
);
if (
  invoiceHtml.startsWith('<div class="g-invoice">') &&
  invoiceHtml.includes('<time dateTime="2026-12-01">') &&
  invoiceHtml.includes('<p class="g-invoice-registration">') &&
  invoiceHtml.includes('T1234567890123') &&
  invoiceHtml.includes('<th scope="row">') &&
  invoiceHtml.includes('<td><span class="g-phrase">8%（軽減<wbr aria-hidden="true"/>税率）</span></td>') &&
  invoiceHtml.includes('<td class="g-order-number">￥899</td>') &&
  invoiceHtml.includes('<dd>￥12,491</dd>') &&
  !invoiceHtml.includes('<button')
) {
  ok('InvoicePage renders the number and date, both parties with the registration number, the items and the totals by tax rate with the amounts as given on the server');
} else {
  fail('InvoicePage renders the number and date, both parties with the registration number, the items and the totals by tax rate with the amounts as given on the server');
}

// 差分の表示（U-79）。サーバーでも、数・表・印・行の中の違い・省いた行を描く。違いが無ければ、表を出さない
const diffHtml = render(h(DiffView, { before: '月額 1,200 円\n同じ\n同じ\nb', after: '月額 1,500 円\n同じ\n同じ\nb\nd', label: '変更', context: 0 }));
if (
  diffHtml.startsWith('<div class="g-diff" role="group" aria-label="変更"><div class="g-diff-bar"><p class="g-diff-summary">2 行を追加、1 行を削除</p><button type="button"') &&
  diffHtml.includes('<thead class="g-sr-only"><tr><th scope="col">変更前の行</th><th scope="col">変更後の行</th><th scope="col">変更</th><th scope="col">内容</th></tr></thead>') &&
  diffHtml.includes('<tr data-kind="removed"><td class="g-diff-num">1</td><td class="g-diff-num"></td><td class="g-diff-sign"><span aria-hidden="true">−</span><span class="g-sr-only">削除</span></td><td class="g-diff-text">月額 <del class="g-diff-mark">1,200</del> 円</td></tr>') &&
  diffHtml.includes('<td class="g-diff-text">月額 <ins class="g-diff-mark">1,500</ins> 円</td>') &&
  diffHtml.includes('<tr class="g-diff-gap"><td colSpan="4">変わらない 3 行</td></tr>') &&
  diffHtml.includes('<td class="g-diff-text"><ins>d</ins></td>') &&
  render(h(DiffView, { before: 'a', after: 'a\n', label: '変更' })) === '<div class="g-diff" role="group" aria-label="変更"><div class="g-diff-bar"><p class="g-diff-summary">違いはありません</p></div></div>' &&
  diffLines('a\nb', 'a\nc').map((line) => line.type).join() === 'same,removed,added'
) {
  ok('DiffView renders the counts, the table with hidden headers, the signs, the inline marks and the skipped rows on the server, and no table when nothing differs');
} else {
  fail('DiffView renders the counts, the table with hidden headers, the signs, the inline marks and the skipped rows on the server, and no table when nothing differs');
}

// 署名の欄（U-80）。線は SVG なので、サーバーでも描ける。描き出しの関数も、DOM 無しで動く
const signStrokes = [
  [
    [0.1, 0.5],
    [0.5, 0.5],
  ],
  [[0.5, 0.2]],
];
const signHtml = render(h(SignaturePad, { label: '署名', defaultValue: signStrokes }));
if (
  signHtml.startsWith(
    '<div class="g-sign" role="group" aria-label="署名"><div class="g-sign-stage" style="--g-sign-ratio:3"><svg class="g-sign-ink" viewBox="0 0 300 100" stroke-width="2.4" aria-hidden="true" focusable="false"><path d="M30 50L90 50L150 50"></path><path d="M150 20h0"></path></svg><button type="button" class="g-sign-surface" aria-label="署名を書く面"',
  ) &&
  !signHtml.includes('g-sign-placeholder') &&
  render(h(SignaturePad, { label: '署名' })).includes('data-empty=""><svg class="g-sign-ink" viewBox="0 0 300 100" stroke-width="2.4" aria-hidden="true" focusable="false"></svg><span class="g-sign-placeholder" aria-hidden="true">ここに署名</span>') &&
  signatureSvg(signStrokes, { width: 300 }) ===
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100" fill="none" stroke="#000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M30 50L90 50L150 50"/><path d="M150 20h0"/></svg>'
) {
  ok('SignaturePad renders the strokes as SVG paths and the placeholder when empty on the server, and signatureSvg returns the same shape as a string');
} else {
  fail('SignaturePad renders the strokes as SVG paths and the placeholder when empty on the server, and signatureSvg returns the same shape as a string');
}

// バーコード（U-81）。サーバーでも、白の地・黒の棒・下の字を描く。バーコードにできない値では、何も描かない
const barcodeHtml = render(h(Barcode, { value: '7351353', format: 'ean8', label: '商品' }));
if (
  barcodeHtml.startsWith(
    '<svg class="g-barcode" role="img" aria-label="商品" viewBox="0 0 81 44" style="--g-barcode-size:162px"><path fill="#fff" d="M0 0h81v44h-81z"></path><path fill="#000" shape-rendering="crispEdges" d="M7 2h1v37h-1zM9 2h1v37h-1zM11 2h3v32h-3z',
  ) &&
  barcodeHtml.endsWith('<tspan x="60.5">3</tspan><tspan x="67.5">7</tspan></text></svg>') &&
  render(h(Barcode, { value: 'ORDER-42', label: '注文', showText: false })).includes('viewBox="0 0 143 36"') &&
  render(h(Barcode, { value: '73513538', format: 'ean8', label: '商品' })) === '' &&
  barcodeBars('5901234123457', 'ean13')?.length === 95 &&
  barcodeBars('日本語') === null
) {
  ok('Barcode renders the ground, the bars with longer guards and the digits on the server, nothing for a value that cannot be encoded, and barcodeBars returns the bars or null');
} else {
  fail('Barcode renders the ground, the bars with longer guards and the digits on the server, nothing for a value that cannot be encoded, and barcodeBars returns the bars or null');
}

// 残り時間（U-82）。サーバーでも、名前のあるタイマーと升を描く。過ぎていても done は出さない（hydration の後に出す）
const countdownHtml = render(h(Countdown, { to: Date.now() + 90 * 60_000 + 30_000, label: '予約枠の確保', largest: 'minute' }));
const countdownPast = render(h(Countdown, { to: Date.now() - 60_000, label: '予約枠の確保', done: '時間切れ' }));
if (
  countdownHtml.startsWith('<span class="g-countdown" data-kind="units" data-state="running"><span class="g-countdown-timer" role="timer" aria-label="予約枠の確保"><span class="g-countdown-cell" aria-hidden="true"><span class="g-countdown-number">90</span><span class="g-countdown-unit">分</span></span>') &&
  countdownHtml.endsWith('<span class="g-sr-only" role="status"></span></span>') &&
  (countdownHtml.match(/g-countdown-cell/g) ?? []).length === 2 &&
  countdownPast.includes('data-state="running"') &&
  (countdownPast.match(/<span class="g-countdown-number">00<\/span>/g) ?? []).length === 4 &&
  !countdownPast.includes('時間切れ') &&
  /<span class="g-countdown-clock" aria-hidden="true">\d:\d\d<\/span>/.test(render(h(Countdown, { to: Date.now() + 5 * 60_000, label: '再送まで', variant: 'clock', largest: 'minute' })))
) {
  ok('Countdown renders a named timer with a fixed number of cells on the server, keeps the zero cells and hides the done content when the end has passed, and renders the clock form');
} else {
  fail('Countdown renders a named timer with a fixed number of cells on the server, keeps the zero cells and hides the done content when the end has passed, and renders the clock form');
}

// 座席の表（U-83）。サーバーでも、名前のある格子・席の名前・選んでいる席・埋まっている席・凡例を描く
const seatMapHtml = render(
  h(SeatMap, {
    label: '座席',
    front: 'スクリーン',
    rows: [
      { label: 'A', seats: [{ id: 'A-1', label: '1', zone: 's' }, { id: 'A-2', label: '2', zone: 's', taken: true }, null, { id: 'A-3', label: '3', zone: 's' }] },
      { label: 'B', seats: [{ id: 'B-1', label: '1' }, null, null, { id: 'B-3', label: '3' }] },
    ],
    zones: [{ id: 's', label: 'S 席' }],
    defaultValue: ['A-3'],
    max: 2,
  }),
);
if (
  seatMapHtml.startsWith('<div class="g-seats"><div class="g-seats-scroll"><div class="g-seats-plan"><div class="g-seats-front">スクリーン</div><div role="grid" aria-label="座席" aria-multiselectable="true" class="g-seats-grid" style="--g-seats-columns:4">') &&
  (seatMapHtml.match(/role="gridcell"/g) ?? []).length === 5 &&
  (seatMapHtml.match(/tabindex="0"/g) ?? []).length === 1 &&
  /role="gridcell" tabindex="0" aria-label="A 列 3 番、S 席" aria-selected="true"/.test(seatMapHtml) &&
  /aria-label="A 列 2 番、S 席、予約済み" aria-disabled="true"/.test(seatMapHtml) &&
  seatMapHtml.includes('aria-label="B 列 1 番" aria-selected="false"') &&
  seatMapHtml.includes('<span class="g-seats-swatch" data-state="taken" aria-hidden="true"></span>予約済み</li>') &&
  seatMapHtml.endsWith('<span class="g-sr-only" role="status"></span></div>')
) {
  ok('SeatMap renders a named grid with the seat names, the selected seat as the only tab stop, a taken seat and the legend on the server');
} else {
  fail('SeatMap renders a named grid with the seat names, the selected seat as the only tab stop, a taken seat and the legend on the server');
}

// 投票（U-84）。サーバーでも、投票の前は選択肢の束だけを描き（結果は出さない）、投票した後は結果を字で描く
const pollOptions = [
  { id: 'a', label: '朝', votes: 30 },
  { id: 'b', label: '夜', votes: 70 },
];
const pollFormHtml = render(h(Poll, { question: 'いつ？', options: pollOptions }));
const pollDoneHtml = render(h(Poll, { question: 'いつ？', options: pollOptions, voted: ['b'] }));
if (
  pollFormHtml.startsWith('<form class="g-poll" noValidate=""><fieldset class="g-field g-fieldset">') &&
  (pollFormHtml.match(/type="radio"/g) ?? []).length === 2 &&
  !pollFormHtml.includes('g-poll-bar') &&
  !pollFormHtml.includes('%') &&
  pollFormHtml.includes('<p class="g-poll-foot"><span>100 票</span></p>') &&
  /^<div class="g-poll" data-state="done" role="group" aria-labelledby="[^"]+" tabindex="-1"><p id="[^"]+" class="g-poll-question">/.test(pollDoneHtml) &&
  pollDoneHtml.includes('<span class="g-poll-count">30 票</span><span class="g-poll-share">30%</span><span class="g-poll-bar" aria-hidden="true" style="--g-poll-share:0.3"></span>') &&
  /<li class="g-poll-result" data-active="">.*<span class="g-sr-only"> あなたの投票<\/span><\/span><span class="g-poll-count">70 票<\/span><span class="g-poll-share">70%<\/span>/.test(pollDoneHtml)
) {
  ok('Poll renders only the choices before voting and the results as text (names, counts, percentages, your vote) after voting on the server');
} else {
  fail('Poll renders only the choices before voting and the results as text (names, counts, percentages, your vote) after voting on the server');
}

// 振り分けの一覧（U-85）。サーバーでも、2 つの一覧に項目を分けて描き、選んだ値を hidden の欄で出す
const transferHtml = render(
  h(TransferList, {
    label: '権限',
    name: 'roles',
    defaultValue: ['edit'],
    items: [
      { value: 'read', label: '閲覧' },
      { value: 'edit', label: '編集' },
      { value: 'bill', label: '請求', disabled: true },
    ],
  }),
);
const transferLists = transferHtml.split('role="listbox"');
if (
  transferHtml.startsWith('<div class="g-transfer" role="group" aria-label="権限"><div class="g-transfer-body"><div class="g-transfer-pane">') &&
  transferLists.length === 3 &&
  (transferLists[1]?.match(/role="option"/g) ?? []).length === 2 &&
  (transferLists[2]?.match(/role="option"/g) ?? []).length === 1 &&
  /role="option" aria-selected="false" aria-disabled="true">/.test(transferLists[1] ?? '') &&
  !transferHtml.includes('data-active') &&
  (transferHtml.match(/<button [^>]*aria-disabled="true"/g) ?? []).length === 2 &&
  transferHtml.includes('<input type="hidden" name="roles" value="edit"/>') &&
  transferHtml.endsWith('<span class="g-sr-only" role="status"><span></span></span></div>')
) {
  ok('TransferList renders both lists with their items, the two disabled move buttons, the hidden inputs and an empty status on the server');
} else {
  fail('TransferList renders both lists with their items, the two disabled move buttons, the hidden inputs and an empty status on the server');
}

// 階層のセレクト（I-47）。サーバーでは閉じたボタンだけを描き、選んだ道筋と hidden の欄を出す（一覧は開くまで描かない）
const cascaderHtml = render(
  h(Cascader, {
    'aria-label': 'カテゴリ',
    name: 'category',
    defaultValue: ['appliance', 'rice'],
    options: [
      { value: 'appliance', label: '家電', children: [{ value: 'rice', label: '炊飯器' }] },
      { value: 'gift', label: 'ギフト券' },
    ],
  }),
);
if (
  cascaderHtml.startsWith('<div class="g-select g-cascader"><button type="button" class="g-select-trigger" role="combobox" aria-haspopup="tree" aria-expanded="false" aria-label="カテゴリ">') &&
  cascaderHtml.includes('<span class="g-select-value">家電 / 炊飯器</span>') &&
  !cascaderHtml.includes('role="tree"') &&
  !cascaderHtml.includes('aria-activedescendant') &&
  cascaderHtml.endsWith('<input type="hidden" name="category" value="appliance"/><input type="hidden" name="category" value="rice"/></div>')
) {
  ok('Cascader renders the closed trigger with the chosen path and one hidden input per level on the server (no tree until it opens)');
} else {
  fail('Cascader renders the closed trigger with the chosen path and one hidden input per level on the server (no tree until it opens)');
}

if (failed) {
  console.error('\nssr smoke test failed.');
  process.exit(1);
}
console.log('\nssr smoke test passed.');
