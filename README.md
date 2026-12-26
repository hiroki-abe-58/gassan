# gassan

**English** · [日本語](./README_ja.md) · [简体中文](./README_zh.md) · [繁體中文](./README_zh-Hant.md) · [한국어](./README_ko.md) · [ไทย](./README_th.md)

A React UI library for SaaS, built on the native `<dialog>`.

Modals, form controls, UI parts, toasts, a command palette, and page templates — from sign-in, errors and pricing to an app shell with settings, members and billing inside it — each placed as a single component.
Focus trapping, Esc, making the background inert and the top layer are **not implemented here at all, not a single line**. The browser does them.
Line breaking for Japanese, Chinese and Korean and accessibility are written down as a specification and verified by tests.

- **Modals** — five kinds; activation gates (buttons that become pressable "once you have read to the end" or "once you have ticked the box", built without `disabled`); title truncation that keeps the accessible name complete; 8 kinds of `CloseReason`, always with a reason when closing is refused; sheets that stop at detents; and four intent-based scrim tokens instead of a hard-coded 60% black
- **Form controls** — text, password, search, number, verification code, checkbox, radio, segmented control, rating, switch, chips, sliders, select, combobox, a calendar with Japanese public holidays and range selection, a time picker, tags, password strength and file drop. Inside they stay native elements; only the frame and the marks are redrawn, and the color follows the theme's accent. Lists and calendars open in the top layer, so a modal never clips them. A `Field` can also put its label inside the input, where it shrinks to the top left on focus or input (`labelPlacement="floating"`)
- **UI parts** — buttons, badges, avatars, progress, skeletons, cards, stats, empty states, description lists, timelines, banners, tabs, accordions, tooltips, popovers, menus, breadcrumbs, pagination, steps, a page header, a data table (sorting, row selection, bulk actions) and a command palette (⌘K)
- **Toasts** — a meter shows how long until the message disappears. It pauses under the pointer and focus, and can be swiped away or closed by hand
- **Page templates** — sign in, sign up, two-step verification, password reset, email verification, sign out, errors for all 40 IANA-registered 4xx / 5xx statuses and for being offline, maintenance, terms and privacy, FAQ, pricing, contact and changelog; an app shell, and settings, members, billing, onboarding and invitation pages inside it
- **Line breaking for Japanese, Chinese and Korean** — text never breaks in the middle of a word, in buttons, titles, table cells and chart summaries alike. Japanese breaks at phrase boundaries (「プロフィールを｜編集」, never 「プロフィールを編｜集」), Chinese at word boundaries, Korean only at spaces. Thai and English are left to the browser, which already breaks them correctly
- **Motion and themes** — four motion levels to choose from (reduced motion always wins), light and dark, and any primary color: its text and fills are derived to meet the WCAG contrast ratios

**Documentation site: <https://hiroki-abe-58.github.io/gassan/#/en>**
— design principles (why modals exist, the 4-layer model, the 5 kinds, accessibility), styles (scrim, color and contrast, theme, sizing, line breaking, motion),
live demos and the API of every component and form control, the page templates, and the specification of 393 behaviors, laid out like the Material Design 3 guidelines.
The site is available in English, [日本語](https://hiroki-abe-58.github.io/gassan/), [简体中文](https://hiroki-abe-58.github.io/gassan/#/zh-Hans), [繁體中文](https://hiroki-abe-58.github.io/gassan/#/zh-Hant), [한국어](https://hiroki-abe-58.github.io/gassan/#/ko) and [ไทย](https://hiroki-abe-58.github.io/gassan/#/th) (switch with the globe button in the top bar).
It has a light / dark theme and a choice of primary colors; whichever color you pick, its text and fills are derived to meet the WCAG contrast ratios.
Every table, count and API description on the site is generated at build time from the specification and the type definitions; no number is written by hand.

The full design lives in [`modal.skill.md`](./modal.skill.md) (a table of 393 behaviors, a decision matrix and a quality rubric).
Put that file in the context when coding with an AI assistant.

| Document | Contents |
|---|---|
| [`docs/traceability.md`](./docs/traceability.md) | Maps each of the 393 behaviors in `modal.skill.md` to the tests and CSS that satisfy it. Verified mechanically by `npm run check:trace` |
| [`docs/requirements-audit.md`](./docs/requirements-audit.md) | The original requirements broken down, one row each: implemented / achieved by composition / on the roadmap |
| [`docs/control-recipes.md`](./docs/control-recipes.md) | Minimal examples of putting gassan's form controls inside a modal, and notes on wrapping components from other libraries for what gassan does not provide |
| [`docs/library-landscape.md`](./docs/library-landscape.md) | Native `<dialog>` vs Base UI vs React Aria vs Radix (as of 2026-09-29, primary sources only) |

The specification (`modal.skill.md`) and the files in `docs/` are written in Japanese.
The documentation site translates its explanations into all six languages; passages quoted from the specification (behavior names and summaries, implementation notes, API descriptions) are shown in the original Japanese.

---

## Installation

Published on npm as [`@genelab/gassan`](https://www.npmjs.com/package/@genelab/gassan).

```bash
npm install @genelab/gassan
```

```tsx
import { Modal } from '@genelab/gassan';
import '@genelab/gassan/styles.css';
```

The peer dependency is React 18.2 or later (19 works too). The bundle already carries `"use client"`, so it can be imported as is from the Next.js App Router.

Built-in strings (screen reader announcements, button labels) default to Japanese.
For English, wrap your app in `<GassanProvider labels={englishLabels}>`; both are exported from the package.
For other languages, pass your own strings to `labels` (a partial object is fine). The documentation site's Chinese, Korean and Thai strings
(`gassan.ts` under [`site/i18n/<lang>/`](https://github.com/hiroki-abe-58/gassan/tree/main/site/i18n)) can be used as a starting point.
Month and weekday names in the calendar, and file sizes, are formatted with `Intl` from `labels.locale` (a BCP 47 tag; `ja-JP` by default).

---

## Minimal example

```tsx
function Example() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)}>Open</button>

      <Modal.Root kind="form" open={open} onOpenChange={setOpen}>
        <Modal.Header>
          <Modal.Controls end={<Modal.Close />} />
          <Modal.Title>Edit profile</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <Modal.Field label="Display name" required>
            {(control) => <Modal.Input {...control} />}
          </Modal.Field>
        </Modal.Body>

        <Modal.Footer>
          <Modal.Button variant="tertiary" closeOnClick="close-button">Cancel</Modal.Button>
          <Modal.Button variant="primary" onAction={save}>Save</Modal.Button>
        </Modal.Footer>
      </Modal.Root>
    </>
  );
}
```

**Keep the modal mounted at all times.** Do not write `{open && <Modal.Root .../>}`.
With conditional mounting, the closing animation simply cannot be drawn.

---

## Page templates

Put one `SiteProvider` at the root of your app (the product name, the logo, the links and your router's link component), and each page is a single component.
The templates' styles are in `templates.css`; load it after `styles.css`.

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
          // A failure shows the default message, which does not reveal which of the two was wrong
          if (!ok) return { error: true };
        }}
      />
    </SiteProvider>
  );
}
```

After sign-in, `AppShell` gives the sidebar, the top bar and, on narrow screens, the navigation drawer; `SettingsPage`, `MembersPage`, `BillingPage`, `OnboardingPage`, `InviteAcceptPage`, `ChatPage`, `AssistantPage`, `MailboxPage`, `ApiKeysPage`, `AuditLogPage`, `NotificationSettingsPage`, `ResourceListPage`, `ResourceDetailPage`, `ResourceFormPage`, `DashboardPage`, `FileManagerPage` and `ImportPage` fill it.
Pass only data and handlers. When a handler returns `{ error }`, the message is announced, and nothing is submitted twice.
Dates are drawn in `SiteProvider`'s `timeZone`. Without one they are drawn in the viewer's time zone, and in UTC until hydration finishes, so the server and the browser never disagree.

---

## The five kinds

Choosing a `kind` sets the defaults for the scrim, dismissal and placement. If a modal fits more than one kind, it is really two modals that should be split.

| kind | Use | Scrim | Esc | Backdrop click |
|---|---|---|:-:|:-:|
| `confirm` | Confirming an irreversible action | default | ○ | ○ |
| `form` | Input | default | ○ | **×** |
| `view` | Viewing, enlarging | default | ○ | ○ |
| `consent` | Consent, mandatory acknowledgement | strong | **×** | **×** |
| `flow` | Multiple steps | default | ○ | **×** |

Even when closing is not allowed, the attempt is never silently ignored. The panel shakes and the reason is announced.

---

## Activation gates

This is where gassan differs most from other libraries.

```tsx
<Modal.Body readGate="read">
  {/* long terms of service */}
  <Modal.Consent gate="terms">I agree to the terms</Modal.Consent>
  <Modal.GateStatus />
</Modal.Body>

<Modal.Footer>
  <Modal.Button variant="primary" gate>Agree and continue</Modal.Button>
</Modal.Footer>
```

**No `disabled`.** The button uses `aria-disabled` instead.
A `disabled` button cannot receive focus, which takes away the user's only way of finding out why it cannot be pressed.
When the button is pressed, gassan announces the reason and moves focus to where the user is stuck.

**"Read to the end" is a logical OR.**

1. The sentinel at the end of the content became visible (mouse, touch)
2. Focus reached the end-of-content marker (keyboard, screen reader)
3. The content never needed scrolling in the first place

Judging by scroll position alone locks out people who read with a virtual cursor: they never fire scroll events, so the button can never be pressed.

Any other condition can be registered with `Modal.Gate`.

```tsx
<Modal.Gate
  name="min-3"
  satisfied={selected.length >= 3}
  reason="Choose at least three"
  focus={() => listRef.current?.focus()}
/>
```

**A gate stays closed until registration is complete.**

Gates are registered in child effects. Effects do not run on the server, and on the client they have not run yet during the first render.
During that window the registry is empty, but that means "not known yet", not "no conditions".
A button with `gate` is rendered with `aria-disabled="true"` even in the server markup,
and switches to the real conditions after mount. If there are no gates at all, it becomes pressable at that point.

| Syntax | Before registration | Meaning |
|---|---|---|
| `gate` / `gate={true}` | closed | The set of conditions to check is not settled yet |
| `gate={['terms']}` | closed | Unregistered names are treated as unsatisfied |
| `gate={[]}` | open | Known to have zero conditions; nothing to wait for |

The server markup and the first client render match, so there is no hydration mismatch.
The reason text can be replaced with `unresolvedReason` on `GassanProvider`.

---

## Line breaking (Japanese, Chinese, Korean)

Left to the browser, Japanese wraps between any two characters, so a narrow button reads 「プロフィールを編｜集」.
Chinese (「编辑个人资｜料」) and Korean (「프로필 편｜집」) break in the middle of a word in the same way.
gassan never breaks inside a word — in titles, descriptions, buttons, field labels, table cells, chart summaries and every other place its components render text.

| Language | Left to the browser | gassan |
|---|---|---|
| Japanese | Breaks between any two characters | Breaks only at phrase boundaries: 「プロフィールを｜編集」 |
| Chinese (Simplified, Traditional) | Breaks inside words: 「编辑个人资｜料」 | Breaks only at word boundaries: 「编辑个人｜资料」 |
| Korean | Breaks inside words: 「프로필 편｜집」 | Breaks only at spaces: 「프로필｜편집」 |
| Thai, Lao, Khmer, Burmese | Finds word boundaries with a dictionary (already correct) | Leaves them alone |
| English and other space-separated languages | Breaks at spaces (already correct) | Leaves them alone |

The rules were chosen by measuring where Chrome actually breaks lines in narrow boxes, language by language.
Thai and its neighbours are deliberately left alone: applying `word-break: keep-all` to them suppresses the browser's own dictionary breaks and makes them break inside words instead.

```tsx
// Inside gassan's components this is on by default. Use Phrase for your own UI
const edit = (
  <button type="button">
    <Phrase>プロフィールを編集</Phrase>
  </button>
);

// Leave line breaking to the browser (the default is 'phrase')
const plain = <GassanProvider lineBreak="browser">{edit}</GassanProvider>;
```

- The language is decided by the characters in the string: kana means Japanese, Hangul means Korean, Han characters without either mean Chinese. A missing `lang` attribute does not change the result.
- Boundaries come from `Intl.Segmenter` plus character-class rules (no extra dependency), and are marked with `<wbr aria-hidden="true">`. The text gets `word-break: keep-all`, and a phrase longer than its box still wraps instead of overflowing. Korean needs no marks: `keep-all` alone makes it break only at spaces.
- Nothing is added to the text, so the accessible name, copied text and search are unchanged. A plain `<wbr>` adds a space to the accessible name in Chrome; `aria-hidden` prevents that.
- The same markup is produced on the server and the client.

---

## Components

| Name | Role |
|---|---|
| `Modal.Root` | Layers 1–3: `<dialog>` / scrim / panel / live region |
| `Modal.Header` `Modal.Controls` | Header and its three slots (1fr auto 1fr) |
| `Modal.Back` `Modal.Close` `Modal.Indicator` | Back / close / current step |
| `Modal.Title` `Modal.Description` | Name and description (wired to aria automatically) |
| `Modal.Body` `Modal.Section` | The only scroll area, and its subsections |
| `Modal.Footer` `Modal.Button` | Button hierarchy, gates, double-submit prevention |
| `Modal.Gate` `Modal.Consent` `Modal.GateStatus` | Activation gates |
| `Modal.Media` `Modal.Gallery` | Images, video, audio, slider |
| `Modal.Field` `Modal.Fieldset` | Wire a name, help text and errors to a single field or a group of options |
| `Modal.Input` `Modal.PasswordInput` `Modal.SearchInput` `Modal.Textarea` `Modal.NumberField` `Modal.CodeInput` | Text input |
| `Modal.Checkbox` `Modal.CheckboxGroup` `Modal.RadioGroup` `Modal.Segmented` `Modal.Rating` `Modal.Switch` `Modal.Chips` | Choices |
| `Modal.Slider` `Modal.RangeSlider` | Sliders (thumb and fill in the theme color) |
| `Modal.Select` `Modal.Combobox` `Modal.DatePicker` | Controls whose list or calendar opens in the top layer |
| `Modal.FileDrop` | A drop zone for files (`accept` applies to drops too) |
| `Modal.Table` `Modal.Alert` | Horizontally scrolling tables, and a summary of submission results |
| `Modal.Chart` | A container for charts you bring (any library, or your own SVG or canvas). Wires up the name (`label`) and a text alternative for the trend (`summary`), and exposes the raw data in a `<details>` |
| `Modal.Handle` | The grip of a sheet. With detents it is a `role="slider"` control; without them, a decorative grab area |
| `ModalHost` `useModals` | Imperative API (`await confirm()`) |
| `Modal.Calendar` `Modal.RangeCalendar` `Modal.DateRangePicker` `Modal.TimePicker` `Modal.ColorPicker` | Calendars with Japanese public holidays and ranges, and a time picker and a color picker drawn in the theme |
| `Modal.TagInput` `Modal.PasswordStrength` | Tags (aware of pasting and IME) and the strength of a new password |
| `Modal.NativeSelect` `Modal.EmailInput` `AddressFields` `NameFields` `BirthDateInput` `BankAccountFields` | Japanese form inputs. Full-width and half-width characters, hyphens and kana are normalized on the receiving side (`normalize` on `Input`, plus functions such as `toHalfWidth`); the address is filled in from the postal code, and furigana from the reading typed before IME conversion. A native select that browsers can autofill, suggestions for mistyped email domains, birth dates with the Japanese era year, and bank accounts that turn a Japan Post Bank symbol and number into transfer details |
| `Modal.MultiSelect` `Modal.DateTimePicker` `InlineEdit` `PaymentCardFields` | More inputs. A select that shows the chosen options as tags and keeps the list open while you choose; a field that makes one value (`YYYY-MM-DDTHH:mm`) out of a date and a time; editing in place, where a value shown as text turns into a field when pressed (Enter saves, Esc cancels, and a failed save keeps what was typed); and card fields that group the number, recognise the brand and work with the browser's card autofill (they send nothing anywhere, and functions such as `isCardNumber` also work for validation on the server) |
| `RichTextEditor` `RichTextContent` `sanitizeRichText` | Rich text. A field for writing with bold, headings, bulleted lists, quotes, code and links, whose value is HTML made of a fixed set of elements; pasted HTML is sanitized before it goes in, and undo is kept by the field. `RichTextContent` displays the saved HTML as React elements without injecting it, and `sanitizeRichText` uses no DOM, so the server can run the same check before saving |
| `VideoPlayer` `AudioPlayer` | Video and audio players. The browser's own controls are not used: play, seek, mute, volume, playback speed, captions and full screen are gassan buttons, sliders and menus with the same names and keys in every browser and language (`k` / Space, arrow keys, `m`, `f` — only while focus is inside the player). The bar always sits below the picture instead of hiding over it. The seek slider reads its position in words ("1 minute 23 seconds of 4 minutes 56 seconds"). No autoplay and no loop |
| `ImageZoom` `ImageViewer` `ImageCompare` | A zoomable image, an image viewer and a before/after comparison. Zooming only changes the size of the image; moving it is the browser's own scrolling, so fingers, the wheel, keys and the scrollbar all work as they are. Zoom with the buttons, `+` / `-` / `0`, Ctrl (⌘) and the wheel, two fingers or a double-click, and the point under the pointer stays where it is. The viewer is a modal that fills the window: move with Previous / Next, the arrow keys or a swipe. It loads only the current image and its neighbors, and nothing until it is opened. The divider of the comparison is a slider laid over the images that says its position in words ("Before 40%, After 60%") |
| `Price` `RatingStars` `ProductCard` `ProductGrid` `RadioCards` | Components for screens that sell things. A price (a discount is also told in words, "Current price" and "Regular price", not by the strikethrough alone), rating stars (read out as one sentence), a product card and its grid (the hit area of the name's link covers the whole card, and the card stays one link), and card-style options (still radios, with a description, a price and a color swatch) |
| `toast` `ToastHost` | Toasts with a meter for the time left |
| `Button` `ButtonLink` `IconButton` `CopyButton` `Badge` `Avatar` `AvatarGroup` `Kbd` `Divider` | Buttons and marks for the page, outside modals |
| `Card` `Stat` `EmptyState` `DescriptionList` `Timeline` `Progress` `Spinner` `Skeleton` `Banner` | Containers, numbers, progress and notices |
| `Tabs` `Accordion` `Tooltip` `Popover` `Menu` `ContextMenu` `Breadcrumbs` `Pagination` `Steps` | Navigation, and the parts that open beside a trigger or where you right-click |
| `PageHeader` `DataTable` `CommandPalette` | A page header, a data table (sorting, row selection, bulk actions) and a command palette (⌘K) |
| `LineChart` `BarChart` `DonutChart` `Sparkline` `BarList` `Gauge` | Charts drawn in SVG and HTML without dependencies. Points can be explored with the keyboard and are read aloud, the raw data opens as a table, and the colors follow the theme |
| `ScatterChart` `RadarChart` `Heatmap` `WaterfallChart` `ParetoChart` `FunnelChart` `FishboneDiagram` `GanttChart` | Charts for analysis: scatter and bubble, radar, heatmap (a table you move through with the arrow keys), waterfall, Pareto, funnel, cause-and-effect (fishbone) diagram and Gantt chart (with weekends, holidays and a today line). Each has a name and a description, and its values are read aloud |
| `Carousel` | A carousel you can swipe or move with Previous / Next and a slide picker. Auto-rotation puts a stop button first and pauses on hover and focus |
| `ChatThread` `ChatComposer` `TypingIndicator` `ChatSuggestions` | Chat between people and with an AI. The list stays put while you read further up, Enter while composing Japanese text never sends, and a streamed answer is read aloud once it is fully written |
| `Tour` | A product tour that points at one part of the screen at a time: it cuts a hole in the scrim to show the target, places the panel beside it, and announces each step. Built on the modal, so the page is blocked and focus stays inside while it is open |
| `QrCode` | Turns a string (a URL, an authenticator app setup, a ticket number) into a QR code image on the spot. No dependencies, and the content is not sent to an outside service. Versions 1 to 40, four error correction levels. The colors stay black on white in a dark color scheme and in forced colors mode (some scanners cannot read an inverted code). `qrMatrix` returns the grid of dark cells, for drawing it yourself on a canvas or in a PDF |
| `Barcode` | Turns a number or a string into a one-dimensional barcode image (SVG) on the spot (product codes (EAN / JAN), order numbers, membership cards, tickets). No dependencies. EAN-13 and EAN-8 (JAN), and Code 128. For EAN, the check digit is added or checked. For Code 128, runs of digits are packed to make the code shorter. The same content is shown as text below the bars. The colors stay black on white (in a dark color scheme and in forced colors mode alike). `barcodeBars` returns the sequence of bars, for drawing it yourself or checking a value |
| `DiffView` | Shows the differences between two strings line by line (confirming a change to terms or settings, the revision history of a document, the before and after of an audit log entry). No dependencies. Added and removed lines are marked with a background color, a sign (+ / −) and words for screen readers, and the words that changed within a line are shaded too. Lines far from a change are left out, and a button shows them all. `diffLines` returns the list of lines, for drawing it yourself |
| `SignaturePad` | A box where a person signs by drawing with a finger, a pen or a mouse (electronic contracts, signatures on delivery, consent). No dependencies. The value is a list of strokes held as fractions of the box, so it does not depend on the size of the screen. It can be drawn with the keyboard too (the arrow keys and Space). Undo one stroke at a time, or clear them all. `signatureSvg` turns the strokes into a single SVG string (it runs on a server too) |
| `Countdown` | Counts the time left until an end time, once a second (the end of a sale, the hold on a booking slot, the wait before something can be sent again). Either a cell for each unit, or a clock form (9:59) that can sit inside a sentence. The number of cells does not change as the time left goes down. It is not announced every second; only the milestones (10 minutes left, 1 minute left and so on) and the end are. When it reaches 0, `onComplete` is called. It can be rendered on the server too, with no hydration mismatch |
| `SeatMap` | Shows the seats of a cinema, a hall or a vehicle in their layout, for people to choose from (aisles, taken seats, price zones, a limit on how many can be chosen). The arrow keys move to the next seat, and Space chooses it. Zones do not rely on color alone; they are written out and read out too. A wide map scrolls sideways |
| `Poll` | Shows a question and its options; after voting, the same box turns into the results (one choice or several, closed polls). Results stay hidden until you vote. Each result is written out as a name, a vote count and a percentage, with the bar drawn below the text. Your own vote is shown with a mark and read out, not by color alone |
| `TransferList` | Moves some of many items to a chosen side: two lists with buttons between them (permissions, visible columns, recipients). Each list is a single tab stop; Space selects, Enter or the buttons move. Disabled items stay where they are, and the value follows the order of `items` |
| `Cascader` | Picks one leaf by walking a hierarchy (category → subcategory → item). Levels are laid out as columns; focus stays on the button while ↑ ↓ move within a column and → ← enter and leave a level. The value is the path of `value`s from the root, and only leaves can be selected |
| `CodeBlock` `TreeView` `NotificationCenter` `Checklist` | A code block with a copy button, a tree view you move through with the arrow keys and by typing, a notification center opened from a bell, and an onboarding checklist that moves focus to the next step |
| `ScrollArea` `PageScrollbar` | Scrollbars the library draws itself, so they look the same in every browser and OS (scrolling itself stays native). Scroll areas inside the components — the modal body, lists, chat, tables — use the same bars |
| `Toolbar` `SplitPane` `BottomNav` `VirtualList` | The groundwork of an app screen: a toolbar you move through with the arrow keys, split panes with a divider you can drag, move with the keyboard or collapse, a bottom navigation bar for phones, and a list that renders only the visible rows however many thousands there are |
| `SortableList` `KanbanBoard` | Screens where the user decides the order: a sortable list you can move by dragging the handle, from the handle's menu or with Alt + arrow keys, and a kanban board that moves cards between columns. Every move announces the new position |
| `Scheduler` | Screens that lay events out over dates and times: month, week, day and agenda views in one component. Events move by dragging, by dragging their bottom edge to change the length, or with Alt + arrow keys. Free time slots can be selected, and every move announces the new date and time |
| `FileBrowser` `UploadList` | Screens for files: a browser that shows the same files and folders as a table or a grid, with folders first, names that open, row selection, a menu of actions per item and a drop target that appears only while files are dragged over it; and a list of uploads in progress, with an overall summary that is announced, a progress bar per file and cancel / retry / remove buttons named after the file |
| `parseCsv` `toCsv` `decodeCsv` `readCsvFile` | Reading and writing CSV. Reading handles quoted fields and detects the delimiter (comma, tab, semicolon) and the encoding (UTF-8, Shift_JIS, UTF-16); writing adds a BOM and CRLF and keeps cells that look like formulas from being run by a spreadsheet |
| `ChatWidget` | A chatbot at the bottom-right of your site. A round launcher opens a small non-modal panel that can expand into a side panel; on phones it becomes a full-screen sheet |
| `SiteProvider` `SignInPage` `SignUpPage` `TwoFactorPage` `ForgotPasswordPage` `ResetPasswordPage` `VerifyEmailPage` `SignOutPage` | Sign-in and account pages (`templates.css`) |
| `AuthDialog` `EmailFirstPage` `MagicLinkPage` `PhoneSignInPage` `QuickSignUpPage` `RegistrationWizardPage` `PasskeyPromptPage` `AccountChooserPage` `ReauthDialog` `GuestAccountCard` | Other ways into sign-in and sign-up: a dialog opened from the header, asking for the email address first, passwordless email links and SMS codes, an email-only provisional sign-up followed by a step-by-step registration that saves as you go, passkeys, an account chooser, re-authentication and expired sessions, and creating an account after a guest checkout |
| `RegistrationPresetPage` `REGISTRATION_PRESETS` `OccupationField` `PurposeField` `PepsField` `TaxResidencyField` `UsPersonField` `DeclarationField` `MyNumberField` `CompanyFields` `IdentityMethodField` `GuardianFields` `MarketingConsentField` | Registration by industry after an email-only sign-up. Fifteen presets (banking, securities, crypto, money transfer, credit cards, online shops, alcohol, B2B, buyback, online consultations, matching, jobs, rentals, tickets, mobile) lay out the steps and fields Japanese law asks for before a transaction, explain why each is asked with the law behind it, and add parental consent, minimum ages and identity verification methods that switch on the law's effective dates. Guidance as of October 2026, not legal advice |
| `OrderReviewPage` `CookieConsent` `ExternalTransmissionList` `CancelSubscriptionPage` | Buying and consent: the final order review that Japan's Act on Specified Commercial Transactions (Article 12-6) requires, with each required item in its own headed section; a banner for cookies and data sent to third parties where Allow all and Necessary only carry equal weight, with a dialog to choose each category; the list of recipients the Telecommunications Business Act (Article 27-12) asks you to publish; and a cancellation flow (reason, one offer, confirmation) that always keeps the way out in view. Guidance as of October 2026, not legal advice |
| `ProductListPage` `ProductDetailPage` | A product list and a product detail page. The list stacks the filters (a panel opened from the "Filters" button when narrow), the count, the sort order, the product grid and the pagination. The detail page has the photos (press one to open the viewer), the options, the quantity, the stock, add to cart, the description, the details, the reviews and related products. The product data, the filtering and sorting, and the cart stay with your app |
| `CartPage` `CheckoutPage` `OrderDetailPage` | Pages for buying. The cart lists the items (quantity, remove), the amounts, a coupon and the button to checkout. Checkout asks for the contact, the delivery address (looked up from the postal code, or chosen from saved addresses), the shipping method and the payment method on one page, keeps the order summary in view, and goes on to the final review (`OrderReviewPage`). The order detail shows the order number, the status, the delivery progress (steps and tracking), the items and the amounts in the same layout as the review. The cart contents, the shipping and discount calculation, the payment (the page never takes card numbers) and storing the order stay with your app |
| `TimeSlots` `BookingPage` `BookingDetailPage` `toICalendar` | Parts and pages for booking. Time slots are a group of radios for choosing one of a fixed set of times (the value is 24-hour `HH:mm`, shown in the clock of the language; taken slots stay in the list as disabled). The booking page asks for the service, the staff member, the date (a calendar), the time (slots) and the customer's details on one page and keeps the booking summary in view. It reports every change, so you pass that day's slots again. The booking detail shows the booking number, the status, the date and time (with the time zone name), the place and the change and cancellation policy, and offers a calendar file (.ics). `toICalendar` returns its content (RFC 5545). The availability, storing the booking, the confirmation email and the payment stay with your app |
| `TableOfContents` `ArticleCard` `ArticleGrid` `ArticleListPage` `ArticlePage` `DocsPage` `richTextOutline` | Parts and pages for reading. The table of contents is navigation that lists links to the headings in a page; it marks the section being read with `aria-current="location"` and moves focus to the heading when a link is pressed (it also follows when the body scrolls inside a container). The article card brings an image, a category, a title, an excerpt, the author, the published date and the reading time together in one card and stretches the hit area of the title link over the whole card. The article list shows the category navigation, one featured article, the grid of cards and the pagination. The article sets the body at a readable line length and adds the table of contents, the tags, a note about the author, the previous and next articles and the related articles. The documentation page lays out the side navigation, the body and the table of contents, builds the breadcrumbs and the previous and next pages from the order of the navigation, and folds the navigation into a side panel in a narrow container. `richTextOutline` takes the headings out of a rich text body and returns them in a form that can be used as a table of contents. The article data, the body, the paging and the search stay with your app |
| `ReactionButton` `Post` `CommentThread` `FeedPage` `PostDetailPage` `ProfilePage` | Parts and pages for communities. The reaction button is a toggle with a count for likes, reposts and bookmarks; it conveys its state with `aria-pressed` and shows it with color, a filled icon and a bolder count. The post puts the author, the time ("5 minutes ago"), the text, the images and only the actions you pass into one article. The comment thread nests replies as lists and hands focus between the reply box and its button as the box opens, sends and closes. The feed never inserts new posts on its own and loads more with a button. The post detail page shows a post and its comments. On the profile page the follow button says in words what pressing it does. The post data, saving and notifications stay with your app |
| `HeroSection` `FeatureSection` `TestimonialSection` `CtaSection` `WaitlistForm` `WaitlistPage` | Sections for landing pages, and a waitlist. The hero puts a short phrase, the page's `h1`, a description, one primary button, a note and a picture in reading order; in a wide container the picture moves beside the text. The feature section is a list whose titles are the links themselves (no repeated "learn more"). The testimonial section writes each voice as a `figure` with a `blockquote`, and lists customer logos with the company name as the alternative text. Only the call-to-action section is tinted. The waitlist asks for an email address and nothing else; once it succeeds, the form is replaced by the result (with the position in line, if you return one), which takes focus. Nothing animates, rotates by itself or counts up. The copy, the pictures and storing the registration stay with your app |
| `ArticleFeedback` `NpsSurvey` `HelpCenterPage` `TicketListPage` `TicketDetailPage` | Parts and pages for support. The "Was this page helpful?" question is a group named by the question with "Yes" and "No"; answering replaces it with a thank-you that takes focus (a link to contact support can appear only after "No"). The survey is 11 radio buttons from 0 to 10, with nothing selected at first and no color per score. The help center has a search, a list of categories, popular articles and an invitation to contact support. The request list writes each status in words, not only in color, and marks unread replies with a badge. The detail page shows the conversation as a list of `article`s and keeps what you wrote if a reply fails. "Mark as solved" and "Reopen request" are one button in one place that changes. Storing and counting the answers and requests stay with your app |
| `ImageCropper` `renderImage` `cropPixels` | Cropping, rotating and flipping an image. You drag the crop area over the image and resize it with handles on the corners and edges. The area and the handles are buttons, so the arrow keys move them too (hold Shift to move further). As a way to work without dragging, there are number fields for the position and size. `aspect` locks the aspect ratio and `shape="round"` shows the area as a circle. Rotation is in 90-degree steps. The value is a fraction of the image after it has been rotated and flipped, so it does not depend on the pixel size of the image or on the size it is shown at. `renderImage` applies the crop, rotation and flip to the pixels with Canvas 2D and returns a `Blob`; `cropPixels` returns the area in pixels (for cropping on the server). No dependency was added |
| `ImageAdjustPanel` `ImageFilterPicker` `ImagePreview` `ImageHistogram` | Color adjustments and filters for photos. `ImageAdjustPanel` is a set of sliders (native range inputs) for brightness, contrast, saturation, warmth, tint, fade and sepia. `ImageFilterPicker` lists thumbnails of the image you are editing, each with a filter applied (native radios; seven filters are built in and you can add your own). `ImagePreview` shows the crop, rotation, flip, adjustments and filter on the spot, without rebuilding the pixels. `ImageHistogram` draws the distribution of brightness, and `readImageHistogram` counts it. Every adjustment is a linear formula per pixel (a color matrix), and the same matrix is applied on screen (an SVG filter) and on export (`adjustments` / `filter` of `renderImage`), so what you see is what gets exported. No dependency was added |
| `LayerPanel` `MaskPainter` | Layers and masks for photos. `LayerPanel` lets you select a layer, toggle its visibility, lock it, reorder it (drag, menu or Alt + arrow keys), rename it in place and change its opacity. Your app owns the value; every change reports the new list and what changed. `MaskPainter` paints an area over the image with a brush (to choose what a generative model should redraw). It has a brush and an eraser, a size, undo, redo and clear, and you can paint with the arrow keys and Space / Enter alone. The value is a list of strokes stored as fractions of the image, so it does not depend on the pixel size. Export the stacked image with `flattenLayers` and the mask with `renderMask` (painted areas white, the rest black; inverted or transparent on request). No dependency was added (Canvas 2D) |
| `PhotoEditorPage` | A page that edits one photo: crop (rotate, flip), color adjustments and filters, switched by tabs. Edits are kept as values (`PhotoEdits`) and pixels are produced only when saving, so what you see is what gets saved. Undo and redo are built in: consecutive moves of the same slider or of the crop area undo in one step, and choosing an aspect ratio is undone together with the crop it changed. "Show original colors" compares with the image before adjustments and filters while keeping the crop. On save, `onSave` receives the exported image (`Blob`) and the edit values; if it returns an `error` or the image cannot be exported, the reason appears at the top of the page and the edits stay |
| `GenerationQueue` `ThumbnailGrid` | Parts for a generative AI workspace. `GenerationQueue` lists the generations you asked for, one row each: name, detail, stage (waiting, percentage, done, failed) and a progress line, with an overall summary that is announced (“2 remaining, 1 failed”). The cancel, retry and remove buttons carry the row's name. The part does not generate anything; your app passes the jobs and their progress. `ThumbnailGrid` lays images out in a grid. The number of columns follows the container width, and captions and per-image actions sit below the image. Pass `onOpen` and each image becomes a button. When an action removes an image, focus moves to the image in the same position |
| `GenerationStudioPage` | A page for generating images: a form for the prompt and settings (size, count, seed, things to leave out), the queue and the results in one place. The page does not generate anything and holds no API. “Generate” passes the values to `onGenerate`, and your app passes the queue (`jobs`) and the results (`results`). An empty prompt is not sent; focus returns to the field. The prompt and settings stay after sending. Pressing a result opens it in the viewer. Per-image actions come from `resultActions` |
| `InpaintPage` | A page for redrawing part of an image (inpainting): paint the area on the image, write a prompt and press “Redraw”. The page does not generate anything and holds no API. It passes the prompt and the painted strokes to `onGenerate`, and your app passes the redrawn image (`result`). Nothing is sent without a painted area or (by default) a prompt. When `result` arrives, the page switches to a before/after comparison with “Use this image” and “Go back and edit”; going back keeps the painted area and the prompt |
| `VideoEditorPage` | A page for editing a video. It ties the preview, the media and captions panel, the timeline and the caption editor to one value (`VideoProject`: tracks and clips, captions, markers) with undo and redo. The page does not composite the video: the value is a table of which media, from where to where, shown when, and it is passed to `onSave` (your app renders the video). You can move, split, add and remove clips, move captions on the timeline, add and edit markers, and undo or redo. A clip whose media is known cannot grow past its source. The preview shows the captions being edited |
| `AudioEditorPage` | A page for editing audio. It ties the timeline, the mixer and the media list to one value (`AudioProject`: tracks and clips, the volume, pan, mute and solo of each track, the master volume, markers) with undo and redo. The page does not play sound: the value is a table of which media, from where to where, played when and at what volume, and it is passed to `onSave` (your app plays and exports the sound). Your app passes the playback position (`currentTime`), whether it is playing (`playing`) and the levels for the meters (`levels`). You can move, split, add and remove clips, balance the volume, add and edit markers, and undo or redo. When the media has peaks, each clip draws its waveform |
| `TwoFactorSetupPage` | A page for setting up two-step verification with an authenticator app. It draws the setup (an `otpauth://` URI) as a QR code on the spot, so the key is not sent to an outside service. For people who cannot scan it, the same key is shown as text, with a link that opens an app on the same device. Once the code is verified, it shows the backup codes (with copy and save-as-file) |
| `InvoicePage` | A page for reading one invoice: the number and dates, who it is billed to and who it is from (with a registration number), the items, and the taxable amount and tax for each rate. It does not calculate tax; it writes the amounts the issuer calculated. A reduced rate is written in words next to the rate on that line. The values you pass can cover what a Japanese qualified invoice must state |
| `Waveform` `readAudioPeaks` | An audio waveform with a range selection. `Waveform` draws the peaks (`peaks`, an array of numbers from 0 to 1) as bars and lays the playback position and the selected range over them. Pass `onSeek` and the whole waveform becomes the playback-position slider; pass `selection` or `onSelectionChange` and the two range thumbs appear (all of them move by keyboard and announce times). The part neither plays nor decodes audio; your app passes the position and the peaks. `readAudioPeaks` decodes an audio file in the browser and returns the peaks and the duration |
| `MediaTimeline` | A multi-track timeline for editing video and audio. Each track (`tracks`) is a list of clips laid out in time order. What you pass decides what it can do: `onSelect` makes clips selectable, `onClipChange` lets them move (drag, drop on another track, or Alt + arrow keys) and lets the selected clip be trimmed with a handle at each end, `onClipSplit` adds splitting at the playhead, and `onSeek` turns the ruler into the playback-position slider. Zoom buttons are included. Clips on one track never overlap (a clip snaps to the nearest free gap). Passing `markers` adds a marker lane under the ruler (`onMarkerSelect` makes markers pressable, `onMarkerChange` lets them move, and `onMarkerAdd` adds one at the playback position). A clip with `peaks` (the peaks of its audio) draws a waveform below its name. The part never rewrites `tracks` or `markers`; it only reports the result, and it neither plays nor exports anything |
| `Mixer` | A mixer. Channels (`channels`) sit side by side, each with volume (a vertical fader), pan, mute, solo and a meter. Only the controls you pass values for appear (`pan`, `muted`, `solo`, `level`). Every change is reported through `onChannelsChange(next, { id, kind })`. The part holds no values and makes no sound; `mixerGain(channel, channels)` returns the volume after mute and solo are taken into account |
| `LevelMeter` | A level meter (`role="meter"`). Converts the amplitude (`level`, 0 to 1) to dB (-60 to 0) for the length of the bar and the announced value. At 1 or above it announces "Clipping" and changes color. Pass two values for a left and a right bar. Can also stand vertically |
| `CaptionEditor` | A caption editor. Edits timed rows (`cues`: start, end and text) in a list. The time fields show "1:23.4", are read on blur or Enter, and move by one step with ↑↓. A row whose end is not after its start is an error; a row that overlaps the previous one gets a notice. Marks the row showing at `currentTime`, and shows "Go to" with `onSeek`. Reports every change through `onCuesChange(next, { id, kind })`. `parseCaptions(text)` and `formatCaptions(cues, format)` read and write WebVTT and SRT |
| `ErrorPage` `MaintenancePage` `ServiceStatusPage` `DocumentPage` `FaqPage` `PricingPage` `ContactPage` `ChangelogPage` `SearchPage` | Errors, maintenance and public pages |
| `AppShell` `SettingsPage` `MembersPage` `BillingPage` `OnboardingPage` `InviteAcceptPage` `ChatPage` `AssistantPage` `MailboxPage` `ApiKeysPage` `AuditLogPage` `NotificationSettingsPage` `ResourceListPage` `ResourceDetailPage` `ResourceFormPage` `DashboardPage` `FileManagerPage` `ImportPage` | The app shell and the pages inside it |
| `GassanProvider` | Replaces UI strings (Japanese by default; `englishLabels` is bundled) and switches line breaking (`lineBreak`) |
| `Phrase` `splitPhrases` | The same line breaking for Japanese, Chinese and Korean text in your own UI (inside gassan's components it is on by default) |

The form controls also have neutral names without `Modal` (`Field`, `Input`, `Select`, `Calendar` …), for use on the page.
The form controls are native elements inside, and take the props from `Modal.Field`'s render prop by simply spreading them.
Groups of options (radios, multiple checkboxes, ratings, two-thumb sliders) are named with `Modal.Fieldset` (`fieldset` / `legend`), not `label`.
Lists and calendars open in the top layer through the popover API, and while one is open, Esc closes only the list.
For controls gassan does not have (a multi-select combobox, for example), wrap a component from another library the same way. Examples are in [`docs/control-recipes.md`](./docs/control-recipes.md).

```tsx
<Modal.Field label="Shipping method">
  {(control) => <Modal.Select {...control} value={shipping} onValueChange={setShipping} options={SHIPPING} />}
</Modal.Field>

<Modal.Fieldset label="Price range">
  <Modal.RangeSlider value={price} onValueChange={setPrice} min={0} max={10000} step={500} showValue />
</Modal.Fieldset>
```

```tsx
<Modal.Chart
  label="Monthly sales (USD thousands)"
  summary="March peaked at 120. From April onward it stays flat at around 100."
  data={<Modal.Table label="Raw data"><table>{/* … */}</table></Modal.Table>}
>
  <MyBarChart />  {/* SVG / canvas / any library. aria-hidden by default */}
</Modal.Chart>
```

```tsx
import { LineChart } from '@genelab/gassan';

<LineChart
  label="Monthly revenue"
  description="Revenue peaked in March."
  data={[
    { month: 'Jan', revenue: 1180, cost: 820 },
    { month: 'Feb', revenue: 1240, cost: 850 },
    { month: 'Mar', revenue: 1520, cost: 900 },
  ]}
  x="month"
  series={[
    { key: 'revenue', label: 'Revenue' },
    { key: 'cost', label: 'Cost' },
  ]}
  area
  table
/>
```

---

## Passing `data-*` through

Every component passes `data-*` straight through to its host element, so they work as E2E selectors.

```tsx
<Modal.Root data-testid="confirm" open={open} onOpenChange={setOpen}>
  <Modal.Footer>
    <Modal.Button variant="primary" data-testid="confirm-ok">OK</Modal.Button>
  </Modal.Footer>
</Modal.Root>
```

Only two things are not passed through, and neither is **dropped silently: both trigger a development-time warning**.

| What you pass | What happens | Use instead |
|---|---|---|
| Names gassan uses internally, such as `data-kind` | Ignored (it would corrupt internal state) | A different name |
| Hyphenated props other than `data-`, such as `aria-label` | Ignored | `label` or `Modal.Title` for the name, `aria-describedby` for the description |

TypeScript exempts hyphenated JSX attribute names from excess property checks,
so **none of these are type errors.** Since types cannot catch them, the runtime refuses to stay quiet.

---

## Sheets and detents

`placement="sheet"` turns the panel into one that slides up from the bottom. Pass `detents` and it stops at those heights.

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
    <Modal.Title>Route</Modal.Title>
  </Modal.Header>
  <Modal.Body>{/* … */}</Modal.Body>
</Modal.Root>
```

Three rules apply.

1. **A fast downward flick does not close the sheet. It drops one detent.** When there are detents, people flick meaning "a bit smaller".
   The sheet closes only when flicked further down from the lowest detent.
2. **The grip is not drag-only.** With detents it becomes `role="slider"`,
   and arrow keys, Home / End and clicks move between detents too. People who cannot drag are not left without a way.
3. **Without detents, the sheet is as tall as its content, as before.** The grip falls back to decoration (`aria-hidden`).
   Something that cannot be moved is never announced as a control.

The snapping logic is factored out into the pure functions `resolveDetents` / `snapToDetent` (importable on their own).

---

## Imperative API

```tsx
const modals = useModals();
const ok = await modals.confirm({ title: 'Delete this?', tone: 'danger' });
```

Put one `<ModalHost />` at the root of your app. Even if two confirms are requested at once, they are shown one at a time.

---

## Browser requirements

gassan uses `<dialog>` `showModal()` `@starting-style` `transition-behavior: allow-discrete` `:has()` `@container`.
All of them are Baseline (`<dialog>` since 2022, the rest since 2023–2024).

Only the CSS `overlay` property used for exit animations is **Limited availability on MDN (not Baseline)**.
gassan therefore carries a JS fallback: on a close request it adds `data-exiting`, draws the exit state while the dialog is still open,
and calls `close()` after `--g-dur-out` (immediately under `prefers-reduced-motion`).
`onExited`, resetting the content, restoring focus and releasing the scroll lock all happen after `close()`.

`requestClose()` is Baseline 2025 and `closedby` is Limited availability. gassan uses neither;
it stops `cancel` and routes everything through its own `requestClose(reason)` (details in [`docs/library-landscape.md`](./docs/library-landscape.md)).

In older environments it degrades to "a modal without animation"; opening, closing and accessibility are preserved.

---

## Development

```bash
npm install
npm run dev              # demos in examples/react (Vite); the bench for on-device checks
npm run site:dev         # open the documentation site locally (http://localhost:5180)
npm run site:build       # write the site to site/dist (check it with npm run site:preview)
npm run verify           # typecheck → lint → test → trace → docs → build → dist / SSR / pack checks
npm run check:consumer   # install the tarball for real and verify it from outside (needs network)
```

The documentation site lives in `site/`. At build time it reads the specification, the traceability table, the verification report
and the type definitions in `src` to assemble its tables and API reference (`site/plugins/gassan-data.ts`).
The code shown for each demo is the demo file itself (`?raw`), so the example and its code cannot drift apart.
Pushing to `main` makes GitHub Actions build the site and publish it to GitHub Pages.

`examples/css-check.html` can be opened directly in a browser.
It is a page for eyeballing what jsdom cannot check: the top layer, exit animations, scrim density and so on.

What has been verified, and what has not, is written up separately in [`VERIFICATION.md`](./VERIFICATION.md).
**"The tests are green" and "it is guaranteed" are different things**,
so the 18 items that can only be checked in a real browser are split out into section 3 of that file.

The change history is in [`CHANGELOG.md`](./CHANGELOG.md), and the release plan up to v1.0 is in [`ROADMAP.md`](./ROADMAP.md).

---

## License

MIT. The full text is in [`LICENSE`](./LICENSE).
