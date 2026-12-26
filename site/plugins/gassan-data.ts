/**
 * `virtual:gassan-data` を提供する Vite プラグイン。
 *
 * 仕様書（modal.skill.md）・追跡表（docs/traceability.md）・検証レポート（VERIFICATION.md）・
 * 公開型（src/*.ts）を読み、サイトが描く表とデータを組み立てる。
 * 読み方は scripts/check-trace.mjs と揃えてある。あちらが検査し、こちらが見せる。
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import type { Plugin } from 'vite';

import type {
  ApiInterface,
  ApiProp,
  BrowserCheck,
  Evidence,
  EvidenceKind,
  GassanData,
  MdTable,
  MotionPresetTokens,
  Priority,
  SpecCategory,
  SpecNote,
  TokenGroup,
} from '../data/schema';

const VIRTUAL_ID = 'virtual:gassan-data';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (path: string): string => readFileSync(join(root, path), 'utf8');

/* -------------------------------------------------------------------------- */
/* Markdown                                                                   */
/* -------------------------------------------------------------------------- */

interface Heading {
  level: number;
  key: string;
  title: string;
  /** 見出し行の次の行 */
  start: number;
  /** 次の同格以上の見出し行（含まない） */
  end: number;
}

/**
 * 見出しで節に割る。コードブロックの中の「## 」は見出しとして数えない
 * （§9 の圧縮ルールは ```text の中に ## を持つ）。
 */
function headings(lines: readonly string[]): Heading[] {
  const found: Omit<Heading, 'end'>[] = [];
  let fenced = false;
  lines.forEach((line, index) => {
    if (line.startsWith('```')) fenced = !fenced;
    if (fenced) return;
    const m = /^(#{2,3}) (.+)$/.exec(line);
    if (!m?.[1] || !m[2]) return;
    const title = m[2].trim();
    const key = /^(付録[A-Z]|\d+(?:-\d+)?|[A-Z])\./.exec(title)?.[1] ?? title;
    found.push({ level: m[1].length, key, title, start: index + 1 });
  });
  return found.map((h, i) => {
    const next = found.slice(i + 1).find((other) => other.level <= h.level);
    return { ...h, end: next ? next.start - 1 : lines.length };
  });
}

/** 表の 1 行をセルに割る。 */
function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

/** テキスト中の最初の表。 */
function firstTable(text: string): MdTable | undefined {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith('|'));
  if (start < 0) return undefined;
  const block: string[] = [];
  for (let i = start; i < lines.length && lines[i]?.startsWith('|'); i += 1) {
    block.push(lines[i] ?? '');
  }
  const [head, , ...rows] = block;
  if (!head) return undefined;
  return { header: cells(head), rows: rows.map(cells) };
}

/** テキスト中のコードブロックを出現順に。 */
function codeBlocks(text: string): { lang: string; text: string }[] {
  return [...text.matchAll(/^```(\w*)\n([\s\S]*?)^```/gm)].map((m) => ({
    lang: m[1] ?? '',
    text: (m[2] ?? '').replace(/\n$/, ''),
  }));
}

/* -------------------------------------------------------------------------- */
/* 仕様書                                                                     */
/* -------------------------------------------------------------------------- */

function parseSkill(): Pick<GassanData, 'sections' | 'tables' | 'code' | 'notes'> & {
  categories: Omit<SpecCategory, 'items'>[];
  items: Map<string, { letter: string; name: string; priority: Priority; summary: string }>;
  frontMatter: Record<string, string>;
} {
  const md = read('modal.skill.md');
  const lines = md.split('\n');

  const frontMatter: Record<string, string> = {};
  const fm = /^---\n([\s\S]*?)\n---/.exec(md);
  for (const line of fm?.[1]?.split('\n') ?? []) {
    const m = /^(\w+): (.*)$/.exec(line);
    if (m?.[1] && m[2] !== undefined) frontMatter[m[1]] = m[2];
  }

  const sections: Record<string, string> = {};
  const tables: Record<string, MdTable> = {};
  const code: Record<string, { lang: string; text: string }> = {};
  const notes: SpecNote[] = [];
  const categories: Omit<SpecCategory, 'items'>[] = [];
  const items = new Map<string, { letter: string; name: string; priority: Priority; summary: string }>();

  for (const h of headings(lines)) {
    const body = lines.slice(h.start, h.end).join('\n').trim();
    sections[h.key] = body;
    const table = firstTable(body);
    if (table) tables[h.key] = table;
    codeBlocks(body).forEach((block, index) => {
      code[`${h.key}#${String(index)}`] = block;
    });

    const note = /^10-(\d+)\. (.+)$/.exec(h.title);
    if (note?.[1] && note[2]) {
      notes.push({ number: `10-${note[1]}`, title: note[2], body: body.replace(/\n---\s*$/, '').trim() });
    }

    const category = /^([A-Z])\. *([^（(]+)/.exec(h.title);
    if (h.level === 3 && category?.[1] && category[2] && table) {
      categories.push({ letter: category[1], name: category[2].trim() });
      for (const row of table.rows) {
        const [id, name, priority, summary] = row;
        if (!id || !name || !priority) continue;
        items.set(id, {
          letter: category[1],
          name,
          priority: priority as Priority,
          summary: summary ?? '',
        });
      }
    }
  }

  return { sections, tables, code, notes, categories, items, frontMatter };
}

/* -------------------------------------------------------------------------- */
/* 追跡表・検証レポート                                                       */
/* -------------------------------------------------------------------------- */

function parseTrace(): { rows: Map<string, { status: string; evidence: Evidence[] }>; legend: MdTable } {
  const md = read('docs/traceability.md');
  const rows = new Map<string, { status: string; evidence: Evidence[] }>();
  for (const m of md.matchAll(/^\| *([A-Z]-\d{2}) *\| *[MSO] *\| *([^|]*?) *\| *([^|]*?) *\|/gm)) {
    const [, id, status, cell] = m;
    if (!id || status === undefined || cell === undefined) continue;
    const evidence = [...cell.matchAll(/`([A-Z]):([^`]*)`/g)].map((e) => ({
      kind: e[1] as EvidenceKind,
      value: (e[2] ?? '').trim(),
    }));
    rows.set(id, { status, evidence });
  }
  const legendStart = md.indexOf('## 状態の語彙');
  const legend = firstTable(md.slice(legendStart)) ?? { header: [], rows: [] };
  return { rows, legend };
}

function parseBrowserChecks(): BrowserCheck[] {
  const md = read('VERIFICATION.md');
  const start = md.indexOf('## 3. jsdom では検証できないもの');
  const end = md.indexOf('## 4. ', start + 1);
  const sec = md.slice(start, end);
  return [...sec.matchAll(/^\| *(B-\d+) *\| *([^|]*?) *\| *([^|]*?) *\| *([^|]*?) *\|$/gm)].map((m) => ({
    id: m[1] ?? '',
    item: m[2] ?? '',
    how: m[3] ?? '',
    diagnosis: m[4] ?? '',
  }));
}

function countTests(): { tests: number; files: number } {
  const dir = join(root, 'tests');
  const files = readdirSync(dir).filter((f) => /\.test\.tsx?$/.test(f));
  let tests = 0;
  for (const f of files) {
    tests += [...readFileSync(join(dir, f), 'utf8').matchAll(/^\s*(?:it|test)\(\s*['"`]/gm)].length;
  }
  return { tests, files: files.length };
}

function countExports(): number {
  const block = /const REQUIRED_EXPORTS = \[([\s\S]*?)\];/.exec(read('scripts/check-dist.mjs'));
  return block?.[1] ? [...block[1].matchAll(/'[^']+'/g)].length : 0;
}

/* -------------------------------------------------------------------------- */
/* 公開型                                                                     */
/* -------------------------------------------------------------------------- */

/** API 表に載せる型。Props で終わるもの以外に、利用者が手で組み立てる型も載せる。 */
const EXTRA_INTERFACES = new Set([
  'BottomNavItem',
  'VirtualListHandle',
  'SortableMove',
  'KanbanColumn',
  'KanbanMove',
  'SchedulerEvent',
  'SchedulerSlot',
  'SchedulerChange',
  'CalendarOptions',
  'RichTextOptions',
  'PlayerSource',
  'PlayerTrack',
  'ViewerImage',
  'CompareImage',
  'SignatureSvgOptions',
  // 写真の編集（U-60）。切り抜きの値と、書き出しの設定。
  'ImageCrop',
  'CropPixels',
  'RenderImageOptions',
  'ImageEditOptions',
  'ImageAdjustments',
  'ImageFilter',
  'ImageHistogramData',
  'ImageLayer',
  'FlattenLayer',
  'FlattenLayersOptions',
  'MaskStroke',
  'RenderMaskOptions',
  'DateRange',
  'DateRangePreset',
  'ConfirmOptions',
  'GassanLabels',
  'ModalGalleryItem',
  'ChipOption',
  'ChoiceOption',
  'SelectOption',
  'FieldControlProps',
  'ControlAria',
  'GroupAria',
  'DismissPolicy',
  'GateEntry',
  'ModalsApi',
  'ToastOptions',
  'ToastAction',
  'ToastPromiseMessages',
  'DescriptionItem',
  'TimelineItem',
  'TabItem',
  'AccordionItem',
  'MenuItem',
  'MenuGroup',
  'MenuSeparator',
  'BreadcrumbItem',
  'StepItem',
  'PasswordRule',
  // ページのテンプレート（P-01〜P-11）。
  'SiteLinks',
  'SiteNavLink',
  'SiteFooterColumn',
  'AuthProvider',
  'MaintenanceUpdate',
  'PricingPlan',
  'PricingComparisonRow',
  'FaqItem',
  'DocumentSection',
  'ChangelogEntry',
  // 購入と同意（P-32〜P-35）。
  'OrderItem',
  'OrderAmount',
  'OrderSubscription',
  'CancelReason',
  'RetentionOffer',
  'ExternalTransmission',
  // API キー・監査ログ・通知の設定（P-36〜P-38）。
  'ApiKey',
  'ApiKeyScope',
  'ApiKeyCreateValues',
  'AuditEvent',
  'AuditLogQuery',
  'NotificationChannel',
  'NotificationTopic',
  'NotificationSettingsValue',
  'QuietHours',
  // 稼働状況・検索結果（P-39・P-40）。
  'ServiceDay',
  'ServiceComponent',
  'ServiceIncident',
  'IncidentUpdate',
  'SearchResult',
  'SearchFacet',
  'SearchFacetOption',
  'SearchQuery',
  // 商品を見せる（I-44・P-47・P-48）。
  'RadioCardOption',
  'ShopProduct',
  'ProductRating',
  'ProductListQuery',
  'ProductOptionGroup',
  'ProductReview',
  // 買う（P-49〜P-51）。
  'CartLine',
  'CartCoupon',
  'CheckoutMethod',
  'CheckoutSavedAddress',
  'CheckoutValues',
  'OrderProgress',
  'OrderShipment',
  // 予約（I-45・P-52・P-53）。
  'TimeSlot',
  'BookingService',
  'BookingStaff',
  'BookingValues',
  'BookingPlace',
  'BookingCalendarEvent',
  'ICalendarEvent',
  // 読む（U-54・U-55・I-43・P-54〜P-56）。
  'TocItem',
  'RichTextHeading',
  'ArticleSummary',
  'ArticleTopic',
  'ArticleAuthor',
  'ArticleCover',
  'PagerLink',
  'DocsNavSection',
  'DocsNavItem',
  // コミュニティ（U-57・U-58・P-57〜P-59）。
  'PostAuthor',
  'PostImage',
  'ThreadComment',
  'CommunityPost',
  'CommunityView',
  'PostHandlers',
  'ProfileUser',
  'ProfileDetail',
  'ProfileStat',
  // ランディングの節と順番待ち（P-60〜P-64）。
  'LandingAction',
  'LandingFeature',
  'LandingLogo',
  'Testimonial',
  // 答えを聞く部品（I-46）と、ヘルプセンター・問い合わせ（P-65〜P-67）。
  'NpsValues',
  'HelpCategory',
  'HelpArticleLink',
  'TicketSummary',
  'TicketMessage',
  'TicketAttachment',
  'PhotoEdits',
  'PhotoAspect',
  'GenerationJob',
  'ThumbnailItem',
  'GenerationRequest',
  'GenerationResult',
  'GenerationSize',
  'InpaintRequest',
  'InpaintResult',
  'VideoProject',
  'VideoEditorTrack',
  'VideoEditorClip',
  'VideoEditorMedia',
  'AudioProject',
  'AudioEditorTrack',
  'AudioPeaks',
  'ReadAudioPeaksOptions',
  'MediaTrack',
  'MediaClip',
  'MediaClipChange',
  'MediaClipSplit',
  'MediaClipRemove',
  'MediaMarker',
  'MediaMarkerChange',
  'MixerChannel',
  'MixerChange',
  'CaptionCue',
  'CaptionChange',
  // 業務アプリの土台（P-41〜P-44）。
  'ResourceQuery',
  'ResourceView',
  'ResourceSection',
  'ResourceFormSection',
  'DashboardStat',
  'DashboardWidget',
  'DashboardLayout',
  // ファイルと CSV の取り込み（U-44・U-45・P-45・P-46）。
  'FileEntry',
  'UploadItem',
  'FileFolder',
  'ImportField',
  'ImportFailure',
  'ParseCsvOptions',
  'ToCsvOptions',
  'ReadCsvOptions',
  // 日本の入力（I-25〜I-31）。
  'JapaneseAddress',
  'PostalAddress',
  'PersonName',
  'BankAccount',
  // 支払いのカード（I-41）。
  'PaymentCard',
  // ログインと登録の形（P-21〜P-30）と業種ごとの登録（P-31・I-32〜I-37）。
  'RegistrationStep',
  'RememberedAccount',
  'RegistrationPreset',
  'RegistrationPresetStep',
  'LawReference',
  'RegistrationValues',
  'TaxResidency',
  'UsPerson',
  'CompanyInfo',
  'GuardianConsent',
  // コマンドパレット（U-27）。
  'CommandItem',
  // データの表（U-26）とアプリの枠（P-12）。
  'DataTableColumn',
  'DataTableSort',
  'DiffLine',
  'DiffSpan',
  'AppNavSection',
  'AppNavItem',
  'AppAccount',
  // アプリの中のページ（P-13〜P-17）。
  'SettingsProfile',
  'SettingsPassword',
  'SettingsTwoFactor',
  'SettingsSession',
  'SettingsSessions',
  'SettingsDeleteAccount',
  'WorkspaceMember',
  'MemberRole',
  'MemberInvitation',
  'MemberInviteValues',
  'BillingPlan',
  'BillingUsage',
  'BillingPaymentMethod',
  'BillingInvoice',
  'InvoiceIssuer',
  'InvoiceParty',
  'InvoiceItem',
  'InvoiceTax',
  'OnboardingStep',
  // グラフ（Q-01〜Q-12）と分析の図（Q-13〜Q-20）。
  'ChartSeries',
  'DonutDatum',
  'BarListItem',
  'ScatterPoint',
  'ScatterSeries',
  'WaterfallDatum',
  'ParetoDatum',
  'FunnelStep',
  'FishboneCategory',
  'FishboneCause',
  'GanttTask',
  // カルーセル（U-28）。
  'CarouselItem',
  // 会話（E-01〜E-08）。
  'ChatMessage',
  'ChatAuthor',
  'ChatSuggestion',
  'ChatConversation',
  'AssistantThread',
  'MailFolder',
  'MailMessage',
  'MailAddress',
  'MailAttachment',
  'MailComposeValues',
  'TreeNode',
  'NotificationEntry',
  'ChecklistItem',
  'TourStep',
  'ColorSwatch',
  'SeatMapRow',
  'SeatMapSeat',
  'SeatMapZone',
  'PollOption',
  'TransferItem',
  'CascaderOption',
]);

/** Props 型 → 既定値を読む関数名。名前から機械的に決まらないものだけ書く。 */
const COMPONENT_OF: Record<string, string> = {
  ModalIconButtonProps: 'ModalClose',
  // どちらのプレーヤーも同じ既定値。動画の側から読む。
  PlayerBaseProps: 'VideoPlayer',
};

function docOf(checker: ts.TypeChecker, node: ts.Node & { name?: ts.Node }): string {
  const symbol = node.name ? checker.getSymbolAtLocation(node.name) : undefined;
  return symbol ? ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim() : '';
}

/** 関数本体の分割代入から「prop 名 → 既定値の式」を集める。 */
function defaultsIn(fn: ts.Node): Map<string, string> {
  const out = new Map<string, string>();
  const visit = (node: ts.Node): void => {
    if (ts.isObjectBindingPattern(node)) {
      for (const el of node.elements) {
        if (!el.initializer) continue;
        const key = (el.propertyName ?? el.name).getText().replace(/^['"]|['"]$/g, '');
        out.set(key, el.initializer.getText());
      }
    }
    // 入れ子の関数（コールバック）の中の分割代入は拾わない。
    if (node !== fn && (ts.isArrowFunction(node) || ts.isFunctionExpression(node))) return;
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(fn, visit);
  return out;
}

function findComponent(sources: readonly ts.SourceFile[], name: string): ts.Node | undefined {
  for (const sf of sources) {
    let found: ts.Node | undefined;
    const visit = (node: ts.Node): void => {
      if (found) return;
      if ((ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) && node.name?.text === name) {
        found = node;
        return;
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
    if (found) return found;
  }
  return undefined;
}

function parseApi(): Record<string, ApiInterface> {
  const program = ts.createProgram([join(root, 'src/index.ts')], {
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  const sources = program.getSourceFiles().filter((sf) => sf.fileName.startsWith(join(root, 'src')));

  const api: Record<string, ApiInterface> = {};
  for (const sf of sources) {
    ts.forEachChild(sf, (node) => {
      if (!ts.isInterfaceDeclaration(node)) return;
      const name = node.name.text;
      const exported = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      if (!exported || !(name.endsWith('Props') || EXTRA_INTERFACES.has(name))) return;

      const component = COMPONENT_OF[name] ?? name.replace(/Props$/, '');
      const fn = name.endsWith('Props') ? findComponent(sources, component) : undefined;
      const defaults = fn ? defaultsIn(fn) : new Map<string, string>();

      const props: ApiProp[] = [];
      for (const member of node.members) {
        if (!(ts.isPropertySignature(member) || ts.isMethodSignature(member)) || !member.name) continue;
        const propName = member.name.getText(sf).replace(/^['"]|['"]$/g, '');
        const type = ts.isPropertySignature(member)
          ? (member.type?.getText(sf) ?? 'unknown')
          : member.getText(sf).replace(/^[^(]*/, '').replace(/;$/, '');
        const defaultValue = defaults.get(propName);
        props.push({
          name: propName,
          type: type.replace(/\s+/g, ' '),
          optional: Boolean(member.questionToken),
          doc: docOf(checker, member),
          ...(defaultValue !== undefined ? { defaultValue } : {}),
        });
      }

      api[name] = {
        name,
        doc: docOf(checker, node),
        extends: (node.heritageClauses ?? []).flatMap((clause) => clause.types.map((t) => t.getText(sf))),
        props,
      };
    });
  }
  return api;
}

/* -------------------------------------------------------------------------- */
/* デザイントークン                                                           */
/* -------------------------------------------------------------------------- */

/** `--g-x: value;` を、直前の「/* --- 見出し」で束ねて読む。値は複数行でもよい（影など）。 */
function tokenDeclarations(block: string): Map<string, { group: string; value: string }> {
  const out = new Map<string, { group: string; value: string }>();
  const marks = [...block.matchAll(/\/\* --- (\w+)/g)].map((m) => ({ at: m.index ?? 0, name: m[1] ?? '' }));
  for (const m of block.matchAll(/(--g-[\w-]+):\s*([^;]+);/g)) {
    const at = m.index ?? 0;
    const group = marks.filter((mark) => mark.at < at).pop()?.name ?? 'other';
    out.set(m[1] ?? '', { group, value: (m[2] ?? '').replace(/\s+/g, ' ').trim() });
  }
  return out;
}

/** `index` の後の最初の `{` から、対応する `}` までの中身。 */
function braceBlock(css: string, index: number): { body: string; end: number } {
  const open = css.indexOf('{', index);
  let depth = 0;
  for (let at = open; at < css.length; at += 1) {
    if (css[at] === '{') depth += 1;
    if (css[at] === '}') {
      depth -= 1;
      if (depth === 0) return { body: css.slice(open + 1, at), end: at + 1 };
    }
  }
  return { body: css.slice(open + 1), end: css.length };
}

function parseTokens(): TokenGroup[] {
  const css = read('src/styles.css');
  const start = css.indexOf('@layer gassan.tokens {');
  const dark = css.indexOf('@media (prefers-color-scheme: dark)', start);
  const light = tokenDeclarations(css.slice(start, dark));
  // ダークの値はダークの @media の中だけ。後ろに続く動きの段（data-g-motion）を混ぜない。
  const darkValues = tokenDeclarations(braceBlock(css, dark).body);

  const groups: TokenGroup[] = [];
  for (const [name, { group, value }] of light) {
    let target = groups.find((g) => g.name === group);
    if (!target) {
      target = { name: group, tokens: [] };
      groups.push(target);
    }
    const darkValue = darkValues.get(name)?.value;
    target.tokens.push({ name, light: value, ...(darkValue !== undefined ? { dark: darkValue } : {}) });
  }
  return groups;
}

/** 動きの段（V-01）。`:where([data-g-motion="…"]) { … }` を書かれた順に読む。 */
function parseMotionPresets(): MotionPresetTokens[] {
  const css = read('src/styles.css');
  const presets: MotionPresetTokens[] = [];
  for (const m of css.matchAll(/:where\(\[data-g-motion="(\w+)"\]\)\s*\{/g)) {
    const tokens: Record<string, string> = {};
    for (const [name, { value }] of tokenDeclarations(braceBlock(css, m.index ?? 0).body)) tokens[name] = value;
    presets.push({ name: m[1] ?? '', tokens });
  }
  return presets;
}

/* -------------------------------------------------------------------------- */
/* 組み立て                                                                   */
/* -------------------------------------------------------------------------- */

export function buildData(): GassanData {
  const skill = parseSkill();
  const trace = parseTrace();
  const pkg = JSON.parse(read('package.json')) as {
    name: string;
    version: string;
    repository?: { url?: string };
  };
  const { tests, files } = countTests();

  const categories: SpecCategory[] = skill.categories.map((c) => ({
    ...c,
    items: [...skill.items.entries()]
      .filter(([, item]) => item.letter === c.letter)
      .map(([id, item]) => ({
        id,
        ...item,
        status: trace.rows.get(id)?.status ?? '—',
        evidence: trace.rows.get(id)?.evidence ?? [],
      })),
  }));

  return {
    meta: {
      packageName: pkg.name,
      version: pkg.version,
      repository: (pkg.repository?.url ?? '').replace(/^git\+/, '').replace(/\.git$/, ''),
      specVersion: skill.frontMatter.version ?? '',
      specUpdated: skill.frontMatter.updated ?? '',
      tests,
      testFiles: files,
      exports: countExports(),
      items: skill.items.size,
    },
    categories,
    sections: skill.sections,
    tables: skill.tables,
    code: skill.code,
    notes: skill.notes,
    browserChecks: parseBrowserChecks(),
    statusLegend: trace.legend,
    api: parseApi(),
    tokens: parseTokens(),
    motionPresets: parseMotionPresets(),
  };
}

/** 変わったらデータを作り直すファイル。 */
const WATCHED = ['modal.skill.md', 'docs/traceability.md', 'VERIFICATION.md', 'package.json', 'src/styles.css'];

export function gassanData(): Plugin {
  return {
    name: 'gassan-data',
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      for (const file of WATCHED) this.addWatchFile(join(root, file));
      return `export const data = ${JSON.stringify(buildData())};`;
    },
    handleHotUpdate({ file, server }) {
      const relevant =
        WATCHED.some((w) => file === join(root, w)) ||
        file.startsWith(join(root, 'src')) ||
        file.startsWith(join(root, 'tests'));
      if (!relevant) return;
      const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
      if (mod) server.moduleGraph.invalidateModule(mod);
      server.ws.send({ type: 'full-reload' });
    },
  };
}
