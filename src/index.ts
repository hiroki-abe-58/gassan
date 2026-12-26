/**
 * gassan — native <dialog> based modal shell for React.
 *
 * 設計仕様は modal.skill.md を参照。
 * このファイルは公開面だけを定義する。
 */

import { ModalBody, ModalSection } from './body';
import { ModalChart } from './chart';
import { ModalCheckbox, ModalCheckboxGroup, ModalRadioGroup, ModalRating, ModalSegmented } from './choices';
import { ModalCalendar, ModalDateRangePicker, ModalRangeCalendar } from './calendar';
import { ModalDatePicker } from './date-picker';
import { ModalDateTimePicker } from './date-time-picker';
import { ModalAlert, ModalChips, ModalField, ModalFieldset, ModalSwitch, ModalTable } from './fields';
import { ModalFileDrop } from './file-drop';
import {
  ModalCodeInput,
  ModalInput,
  ModalNumberField,
  ModalPasswordInput,
  ModalSearchInput,
  ModalTextarea,
} from './inputs';
import { ModalPasswordStrength } from './password-strength';
import { ModalNativeSelect } from './native-select';
import { ModalEmailInput } from './email-input';
import { ModalCombobox, ModalMultiSelect, ModalSelect } from './select';
import { ModalRangeSlider, ModalSlider } from './slider';
import { ModalTagInput } from './tag-input';
import { ModalTimePicker } from './time-picker';
import { ModalColorPicker } from './color-picker';
import { ModalButton, ModalFooter } from './footer';
import { ModalConsent, ModalGate, ModalGateStatus } from './gate';
import {
  ModalBack,
  ModalClose,
  ModalControls,
  ModalDescription,
  ModalHeader,
  ModalIndicator,
  ModalTitle,
} from './header';
import { ModalGallery, ModalMedia } from './media';
import { ModalHandle } from './sheet';
import { ModalRoot } from './root';

/* ---------------------------------------------------------------- components */

export { ModalRoot } from './root';
export { ModalHeader, ModalControls, ModalBack, ModalClose, ModalIndicator, ModalTitle, ModalDescription } from './header';
export { ModalBody, ModalSection } from './body';
export { ModalFooter, ModalButton } from './footer';
export { ModalGate, ModalConsent, ModalGateStatus, useGateRegistration } from './gate';
export { ModalMedia, ModalGallery } from './media';
export { ModalField, ModalFieldset, ModalChips, ModalSwitch, ModalTable, ModalAlert } from './fields';
export {
  ModalInput,
  ModalPasswordInput,
  ModalSearchInput,
  ModalTextarea,
  ModalNumberField,
  ModalCodeInput,
} from './inputs';
export { ModalCheckbox, ModalCheckboxGroup, ModalRadioGroup, ModalSegmented, ModalRating } from './choices';
export { ModalSlider, ModalRangeSlider } from './slider';
export { ModalSelect, ModalCombobox, ModalMultiSelect } from './select';
export { ModalDatePicker } from './date-picker';
export { ModalDateTimePicker } from './date-time-picker';
export { ModalCalendar, ModalRangeCalendar, ModalDateRangePicker, commonDateRanges } from './calendar';
export { ModalTimePicker } from './time-picker';
export { ModalColorPicker } from './color-picker';
export { ModalTagInput } from './tag-input';
export { ModalPasswordStrength } from './password-strength';
export { ModalNativeSelect } from './native-select';
export { ModalEmailInput } from './email-input';
/*
 * 日本の入力の束（住所・名前・生年月日・口座）は、名前つき export だけにする（Modal 名前空間に入れない）。
 * 入れると Modal だけを使うアプリの束に、住所の検索や口座の変換まで載る（minify した束で約 7 KB）。モーダルの中でも同じ部品を使える。
 */
export { NameFields } from './name-fields';
export { AddressFields } from './address-fields';
export { BirthDateInput } from './birth-date-input';
export { BankAccountFields } from './bank-account-fields';
// その場の編集（I-40）と、支払いのカードの欄（I-41）。カードの番号と有効期限の関数は、単体でも使える。
export { InlineEdit } from './inline-edit';
export { PaymentCardFields } from './payment-card-fields';
export { cardBrand, cardCodeLength, formatCardNumber, isCardNumber, formatCardExpiry, isCardExpiry, CARD_BRAND_NAMES } from './payment';
export { RichTextEditor } from './rich-text-editor';
export { RichTextContent } from './rich-text-content';
export { sanitizeRichText, parseRichText, richTextOutline, linkHref } from './rich-text';
// 動画と音声のプレーヤー（U-46 / U-47）。
export { VideoPlayer, AudioPlayer } from './media-player';
// 拡大できる画像・画像のビューア・前後の比較（U-48〜U-50）。
export { ImageZoom } from './image-zoom';
export { ImageViewer } from './image-viewer';
export { ImageCompare } from './image-compare';
// 価格・評価の表示・商品のカード（U-51〜U-53）と、カードの形の選択肢（I-44）。
export { Price, RatingStars, ProductCard, ProductGrid } from './product';
export { RadioCards } from './choices';
// 時刻の枠（I-45）と、予定表のファイル（iCalendar）。
export { TimeSlots } from './time-slots';
export { toICalendar } from './icalendar';
// 目次（U-54）と、記事のカード（U-55）。
export { TableOfContents } from './table-of-contents';
export { ArticleCard, ArticleGrid } from './article';
export {
  toHalfWidth,
  toFullWidth,
  normalizeText,
  normalizeAddress,
  toKatakana,
  toHiragana,
  isKana,
  toZenginKana,
  digitsOf,
  formatPostalCode,
  isPostalCode,
  normalizePhone,
  isPhoneNumber,
  isMobilePhone,
  isCorporateNumber,
  normalizeInvoiceNumber,
  isInvoiceNumber,
  isMyNumber,
  YUCHO_BANK_CODE,
  yuchoToBranch,
  COMMON_EMAIL_DOMAINS,
  CARRIER_EMAIL_DOMAINS,
  normalizeEmail,
  suggestEmail,
  isCarrierEmail,
  ageOn,
  japaneseEra,
  PREFECTURES,
} from './japanese';
export { toast, ToastHost, resetToasts } from './toast';
export { ModalFileDrop } from './file-drop';
export { ModalChart } from './chart';

/* ------------------------------------------------------------------- ui parts */

// ページの上で使う部品（U-01〜U-27）。モーダルの部品ではないので Modal 名前空間には入れない。
export { Button, ButtonLink, IconButton, CopyButton } from './button';
export { CodeBlock } from './code-block';
export { TreeView } from './tree-view';
export { NotificationCenter } from './notification-center';
export { Checklist } from './checklist';
export { Tour } from './tour';
export { QrCode } from './qr-code';
export { qrMatrix } from './internal/qr';
export { DiffView } from './diff-view';
export { diffLines } from './internal/diff';
export { SignaturePad } from './signature-pad';
export { signatureSvg } from './internal/signature';
export { Barcode } from './barcode';
export { barcodeBars } from './internal/barcode';
export { Countdown } from './countdown';
export { SeatMap } from './seat-map';
export { Poll } from './poll';
export { TransferList } from './transfer-list';
export { Cascader } from './cascader';
export { Badge, Avatar, AvatarGroup, Kbd, Divider, Card, Stat, EmptyState, DescriptionList, Timeline } from './display';
export { Progress, Spinner, Skeleton, Banner } from './feedback';
export { Tabs } from './tabs';
export { Accordion } from './disclosure';
export { Tooltip, Popover, Menu, ContextMenu } from './overlay';
export { Breadcrumbs, Pagination, Steps } from './navigation';
export { PageHeader } from './page-header';
export { DataTable } from './data-table';
export { CommandPalette } from './command-palette';
export { LineChart, BarChart, DonutChart, Sparkline, BarList, Gauge } from './charts';
export { ScatterChart } from './scatter-chart';
export { RadarChart } from './radar-chart';
export { Heatmap } from './heatmap';
export { WaterfallChart } from './waterfall-chart';
export { ParetoChart } from './pareto-chart';
export { FunnelChart } from './funnel-chart';
export { FishboneDiagram } from './fishbone-diagram';
export { GanttChart } from './gantt-chart';
export { Carousel } from './carousel';
export { ChatThread, ChatComposer, TypingIndicator, ChatSuggestions } from './chat';
export { ChatWidget } from './chat-widget';
export { ScrollArea, PageScrollbar, SCROLLBAR_VISIBILITIES } from './scroll-area';
// 土台の部品（U-36〜U-39）。アプリの種類を問わずに使う、操作の列・面の分割・下の案内・長い一覧。
export { Toolbar, ToolbarGroup } from './toolbar';
export { SplitPane } from './split-pane';
export { BottomNav } from './bottom-nav';
export { VirtualList } from './virtual-list';
// 並べ替え（U-40・U-41）。つまみを掴んで引く・つまみのメニュー・Alt + 矢印で、項目やカードを動かす。
export { SortableList } from './sortable';
export { KanbanBoard } from './kanban';
export { Scheduler } from './scheduler';
// ファイル（U-44・U-45）。ファイルとフォルダの一覧と、アップロードの進み具合。
export { FileBrowser } from './file-browser';
export { UploadList } from './upload-list';
// CSV の読み書き（P-46 の取り込みが使う。表の書き出しにも使える）。
export { parseCsv, toCsv, decodeCsv, readCsvFile } from './csv';

/* ------------------------------------------------------------------ templates */

// SaaS のページのテンプレート（P-01〜）。見た目は templates.css（styles.css の後に読み込む）。
export { SiteProvider, SiteLink, useSite } from './templates/site';
export { AuthLayout, StatusLayout } from './templates/layouts';
export { SignInPage, SignUpPage, ForgotPasswordPage, ResetPasswordPage, TwoFactorPage, TwoFactorSetupPage, VerifyEmailPage, SignOutPage } from './templates/auth';
export { AuthDialog } from './templates/auth-dialog';
export { EmailFirstPage, MagicLinkPage, PhoneSignInPage } from './templates/passwordless';
export { QuickSignUpPage, RegistrationWizardPage, GuestAccountCard } from './templates/registration';
export { PasskeyPromptPage, AccountChooserPage, ReauthDialog } from './templates/session';
export {
  OccupationField,
  PurposeField,
  PepsField,
  UsPersonField,
  TaxResidencyField,
  DeclarationField,
  MyNumberField,
  CompanyFields,
  IdentityMethodField,
  identityMethods,
  GuardianFields,
  MarketingConsentField,
} from './templates/registration-fields';
export { RegistrationPresetPage, emptyRegistrationValues } from './templates/registration-preset-page';
export { REGISTRATION_PRESETS } from './templates/registration-presets';
export {
  japaneseRegistrationLabels,
  englishRegistrationLabels,
  useRegistrationLabels,
  REGISTRATION_PRESET_IDS,
  OCCUPATIONS,
  PURPOSES,
} from './templates/registration-labels';
export { OrderReviewPage, CancelSubscriptionPage } from './templates/commerce';
export { CookieConsent, ExternalTransmissionList, CONSENT_CATEGORIES } from './templates/consent';
export { ApiKeysPage } from './templates/api-keys';
export { AuditLogPage } from './templates/audit-log';
export { NotificationSettingsPage } from './templates/notification-settings';
export { ServiceStatusPage } from './templates/service-status';
export { SearchPage } from './templates/search';
// 商品を見せる（P-47・P-48）。商品の一覧と詳細。
export { ProductListPage, ProductDetailPage } from './templates/shop';
// 買う（P-49〜P-51）。カート・注文の手続き・注文の詳細。
export { CartPage } from './templates/cart';
export { CheckoutPage } from './templates/checkout';
export { OrderDetailPage } from './templates/order-detail';
export { InvoicePage } from './templates/invoice';
export { BookingPage, BookingDetailPage } from './templates/booking';
export { ArticleListPage, ArticlePage } from './templates/articles';
export { DocsPage } from './templates/docs';
// 数つきの切り替えボタン（U-56）・投稿（U-57）・コメントのスレッド（U-58）と、そのページ（P-57〜P-59）。
export { ReactionButton, Post, CommentThread } from './community';
export { FeedPage, PostDetailPage, ProfilePage } from './templates/community';
// ランディングの節（P-60〜P-63）と、順番待ち（P-64）。
export { HeroSection, FeatureSection, TestimonialSection, CtaSection, WaitlistForm, WaitlistPage } from './templates/landing';
export type {
  HeroSectionProps,
  LandingSectionProps,
  FeatureSectionProps,
  TestimonialSectionProps,
  CtaSectionProps,
  WaitlistFormProps,
  WaitlistPageProps,
  LandingAction,
  LandingFeature,
  LandingLogo,
  Testimonial,
  WaitlistResult,
} from './templates/landing';
// 「役に立ちましたか」（U-59）・勧める可能性のアンケート（I-46）と、ヘルプセンター・問い合わせのページ（P-65〜P-67）。
export { ArticleFeedback, NpsSurvey } from './survey';
export type { ArticleFeedbackProps, NpsSurveyProps, NpsValues } from './survey';
export { HelpCenterPage, TicketListPage, TicketDetailPage } from './templates/support';
// 画像の切り抜き・回転・反転（U-60）と、その書き出し。
export { ImageCropper } from './image-cropper';
export type { ImageCropperProps } from './image-cropper';
export { FULL_CROP, cropPixels } from './internal/crop';
export type { ImageCrop, CropPixels } from './internal/crop';
export { renderImage, readImageHistogram, renderMask, flattenLayers } from './image-edit';
export type { ImageSource, ImageEditOptions, RenderImageOptions, RenderMaskOptions, FlattenLayer, FlattenLayersOptions } from './image-edit';
export { LayerPanel } from './layer-panel';
export type { LayerPanelProps, ImageLayer, LayerChange } from './layer-panel';
export { MaskPainter } from './mask-painter';
export type { MaskPainterProps } from './mask-painter';
export type { MaskStroke } from './internal/mask';
export { ImageAdjustPanel, ImageFilterPicker, ImageHistogram } from './image-adjust';
export type { ImageAdjustPanelProps, ImageFilterPickerProps, ImageHistogramProps } from './image-adjust';
export { ImagePreview } from './image-preview';
export type { ImagePreviewProps } from './image-preview';
export { IMAGE_FILTERS, NO_ADJUSTMENTS, imageColorMatrix } from './internal/color-matrix';
export type { ColorMatrix, ImageAdjustmentKey, ImageAdjustments, ImageFilter, ImageFilterId, ImageHistogramData } from './internal/color-matrix';
// 生成の待ち行列（U-67）・サムネイルの一覧（U-68）。
export { GenerationQueue } from './generation-queue';
export type { GenerationQueueProps, GenerationJob, GenerationStatus } from './generation-queue';
export { ThumbnailGrid } from './thumbnail-grid';
export type { ThumbnailGridProps, ThumbnailItem } from './thumbnail-grid';
export { Waveform } from './waveform';
export type { WaveformProps } from './waveform';
export { readAudioPeaks } from './audio-peaks';
export type { AudioPeaks, ReadAudioPeaksOptions } from './audio-peaks';
export { LevelMeter } from './level-meter';
export type { LevelMeterProps } from './level-meter';
export { Mixer, mixerGain } from './mixer';
export type { MixerProps, MixerChannel, MixerChange } from './mixer';
export { CaptionEditor } from './caption-editor';
export type { CaptionEditorProps, CaptionChange } from './caption-editor';
export { parseCaptions, formatCaptions } from './captions';
export type { CaptionCue, CaptionFormat } from './captions';
export { MediaTimeline } from './media-timeline';
export type { MediaTimelineProps, MediaTrack, MediaClip, MediaClipChange, MediaClipSplit, MediaClipRemove, MediaMarker, MediaMarkerChange } from './media-timeline';
// 写真の編集のページ（P-68）。
export { PhotoEditorPage } from './templates/photo-editor';
export type { PhotoEditorPageProps, PhotoEdits, PhotoAspect } from './templates/photo-editor';
// 画像の生成のページ（P-69）。
export { GenerationStudioPage } from './templates/generation-studio';
export type { GenerationStudioPageProps, GenerationRequest, GenerationResult, GenerationSize } from './templates/generation-studio';
// 描き直しのページ（P-70）。
export { InpaintPage } from './templates/inpaint';
export type { InpaintPageProps, InpaintRequest, InpaintResult } from './templates/inpaint';
// 動画の編集のページ（P-71）。
export { VideoEditorPage } from './templates/video-editor';
export type { VideoEditorPageProps, VideoProject, VideoEditorTrack, VideoEditorClip, VideoEditorMedia } from './templates/video-editor';
export { AudioEditorPage } from './templates/audio-editor';
export type { AudioEditorPageProps, AudioProject, AudioEditorTrack, AudioEditorClip, AudioEditorMedia } from './templates/audio-editor';
export type {
  HelpCenterPageProps,
  HelpCategory,
  HelpArticleLink,
  TicketListPageProps,
  TicketSummary,
  TicketStatus,
  TicketDetailPageProps,
  TicketMessage,
  TicketAttachment,
} from './templates/support';
// 業務アプリの土台（P-41〜P-44）。記録の一覧・詳細・作成と編集、ダッシュボード。
export { ResourceListPage } from './templates/resource-list';
export { ResourceDetailPage } from './templates/resource-detail';
export { ResourceFormPage } from './templates/resource-form';
export { DashboardPage } from './templates/dashboard';
// ファイルの管理（P-45）と、CSV の取り込み（P-46）。
export { FileManagerPage } from './templates/file-manager';
export { ImportPage } from './templates/import';
export { ErrorPage, MaintenancePage } from './templates/status';
export { SiteLayout } from './templates/site-layout';
export { DocumentPage, FaqPage, PricingPage, ContactPage, ChangelogPage } from './templates/public';
export { AppShell } from './templates/app-shell';
export { SettingsPage, SettingsSection } from './templates/settings';
export { MembersPage } from './templates/members';
export { BillingPage } from './templates/billing';
export { OnboardingPage } from './templates/onboarding';
export { InviteAcceptPage } from './templates/invite';
export { ChatPage, AssistantPage } from './templates/conversations';
export { MailboxPage } from './templates/mailbox';
export { ERROR_STATUSES, japaneseTemplateLabels, englishTemplateLabels } from './templates/labels';

/*
 * フォーム部品の中立の名前。ページの上でもモーダルの中でも同じ部品なので、Modal を付けずに書ける。
 * Modal.Input / ModalInput は残す（同じものを指す）。
 */
export { ModalField as Field, ModalFieldset as Fieldset, ModalChips as Chips, ModalSwitch as Switch, ModalTable as Table, ModalAlert as Alert } from './fields';
export {
  ModalInput as Input,
  ModalPasswordInput as PasswordInput,
  ModalSearchInput as SearchInput,
  ModalTextarea as Textarea,
  ModalNumberField as NumberField,
  ModalCodeInput as CodeInput,
} from './inputs';
export {
  ModalCheckbox as Checkbox,
  ModalCheckboxGroup as CheckboxGroup,
  ModalRadioGroup as RadioGroup,
  ModalSegmented as Segmented,
  ModalRating as Rating,
} from './choices';
export { ModalSlider as Slider, ModalRangeSlider as RangeSlider } from './slider';
export { ModalSelect as Select, ModalCombobox as Combobox, ModalMultiSelect as MultiSelect } from './select';
export { ModalDatePicker as DatePicker } from './date-picker';
export { ModalDateTimePicker as DateTimePicker } from './date-time-picker';
export { ModalCalendar as Calendar, ModalRangeCalendar as RangeCalendar, ModalDateRangePicker as DateRangePicker } from './calendar';
export { ModalTimePicker as TimePicker } from './time-picker';
export { ModalColorPicker as ColorPicker } from './color-picker';
export { ModalTagInput as TagInput } from './tag-input';
export { ModalPasswordStrength as PasswordStrength } from './password-strength';
export { ModalNativeSelect as NativeSelect } from './native-select';
export { ModalEmailInput as EmailInput } from './email-input';
export { ModalFileDrop as FileDrop } from './file-drop';
export { ModalChart as Chart } from './chart';
export { ModalHandle } from './sheet';
export { ModalHost, useModals, confirm, resetModalQueue } from './imperative';
export { GassanProvider, japaneseLabels, englishLabels, useLabels } from './labels';
export { japaneseHoliday, japaneseHolidays, japaneseHolidayNames, japaneseHolidayResolver } from './holidays';
export type { Holiday, HolidayResolver, JapaneseHolidayKey } from './holidays';
export { DATE_RANGE_PRESETS } from './internal/dates';
export type { DateRange, DateRangePresetKey } from './internal/dates';
export { Phrase } from './phrase';
export { splitPhrases } from './internal/phrase';

/* --------------------------------------------------------------------- types */

export type {
  CloseReason,
  ScrimToken,
  SizeToken,
  PlacementToken,
  PlacementOption,
  ModalKind,
  DismissPolicy,
  GateEntry,
  ButtonVariant,
  GateSelector,
  MotionPreset,
} from './types';
export { KIND_DEFAULTS, DEFAULT_BLOCKED_MESSAGE, DEFAULT_UNRESOLVED_GATE_MESSAGE, MOTION_PRESETS } from './types';

export type { DataAttributes } from './internal/passthrough';
export type { ModalRootProps } from './root';
export type {
  ModalHeaderProps,
  ModalControlsProps,
  ModalIconButtonProps,
  ModalIndicatorProps,
  ModalTitleProps,
  ModalDescriptionProps,
} from './header';
export type { ModalBodyProps, ModalSectionProps } from './body';
export type { ModalFooterProps, ModalButtonProps } from './footer';
export type { ModalGateProps, ModalConsentProps, ModalGateStatusProps } from './gate';
export type { ModalMediaProps, ModalGalleryProps, ModalGalleryItem } from './media';
export type { ModalHandleProps } from './sheet';
export type {
  ModalFieldProps,
  FieldControlProps,
  ControlAria,
  ModalFieldsetProps,
  ModalChipsProps,
  ChipOption,
  ModalSwitchProps,
  ModalTableProps,
  ModalAlertProps,
} from './fields';
export type {
  ModalInputProps,
  ModalPasswordInputProps,
  ModalSearchInputProps,
  ModalTextareaProps,
  ModalNumberFieldProps,
  ModalCodeInputProps,
} from './inputs';
export type {
  GroupAria,
  ModalCheckboxProps,
  ChoiceOption,
  ModalCheckboxGroupProps,
  ModalRadioGroupProps,
  ModalSegmentedProps,
  ModalRatingProps,
} from './choices';
export type { ModalSliderProps, ModalRangeSliderProps } from './slider';
export type { SelectOption, ModalSelectProps, ModalComboboxProps, ModalMultiSelectProps } from './select';
export type { ModalDatePickerProps, CalendarOptions } from './date-picker';
export type { ModalDateTimePickerProps } from './date-time-picker';
export type { ModalCalendarProps, ModalRangeCalendarProps, ModalDateRangePickerProps, DateRangePreset } from './calendar';
export type { ModalTimePickerProps } from './time-picker';
export type { ModalColorPickerProps, ColorSwatch } from './color-picker';
export type { ModalTagInputProps } from './tag-input';
export type { ModalPasswordStrengthProps, PasswordRule, PasswordScore } from './password-strength';
export type { ModalNativeSelectProps } from './native-select';
export type { ModalEmailInputProps } from './email-input';
export type { NameFieldsProps, PersonName } from './name-fields';
export type { AddressFieldsProps, JapaneseAddress, PostalAddress } from './address-fields';
export type { BirthDateInputProps } from './birth-date-input';
export type { BankAccountFieldsProps, BankAccount, BankAccountType } from './bank-account-fields';
export type { InlineEditProps } from './inline-edit';
export type { PaymentCardFieldsProps, PaymentCard } from './payment-card-fields';
export type { RichTextEditorProps } from './rich-text-editor';
export type { RichTextContentProps } from './rich-text-content';
export type { RichTextTool, RichTextTag, RichTextNode, RichTextElement, RichTextOptions, RichTextHeading } from './rich-text';
export type { PlayerBaseProps, VideoPlayerProps, AudioPlayerProps, PlayerSource, PlayerTrack } from './media-player';
export type { ImageZoomProps } from './image-zoom';
export type { ImageViewerProps, ViewerImage } from './image-viewer';
export type { ImageCompareProps, CompareImage } from './image-compare';
export type { PriceProps, RatingStarsProps, ProductCardProps, ProductGridProps } from './product';
export type { RadioCardsProps, RadioCardOption } from './choices';
export type { TimeSlotsProps, TimeSlot } from './time-slots';
export type { ICalendarEvent } from './icalendar';
export type { TableOfContentsProps, TocItem } from './table-of-contents';
export type { ArticleCardProps, ArticleGridProps } from './article';
export type { CardBrand } from './payment';
export type { YuchoTransferAccount } from './japanese';
export type {
  ToastAction,
  ToastHostProps,
  ToastOptions,
  ToastPosition,
  ToastPromiseMessages,
  ToastTone,
} from './toast';
export type { ButtonProps, ButtonLinkProps, ButtonSize, IconButtonProps, CopyButtonProps } from './button';
export type { CodeBlockProps } from './code-block';
export type { TreeViewProps, TreeNode } from './tree-view';
export type { NotificationCenterProps, NotificationEntry } from './notification-center';
export type { ChecklistProps, ChecklistItem } from './checklist';
export type { TourProps, TourStep } from './tour';
export type { QrCodeProps } from './qr-code';
export type { QrLevel } from './internal/qr';
export type { DiffViewProps } from './diff-view';
export type { DiffLine, DiffSpan } from './internal/diff';
export type { SignaturePadProps } from './signature-pad';
export type { SignatureStroke, SignatureSvgOptions } from './internal/signature';
export type { BarcodeProps } from './barcode';
export type { BarcodeFormat } from './internal/barcode';
export type { CountdownProps } from './countdown';
export type { CountdownUnit } from './internal/countdown';
export type { SeatMapProps, SeatMapRow, SeatMapSeat, SeatMapZone } from './seat-map';
export type { PollOption, PollProps } from './poll';
export type { TransferItem, TransferListProps } from './transfer-list';
export type { CascaderOption, CascaderProps } from './cascader';
export type {
  StatusTone,
  BadgeProps,
  AvatarProps,
  AvatarSize,
  AvatarGroupProps,
  KbdProps,
  DividerProps,
  CardProps,
  StatProps,
  EmptyStateProps,
  DescriptionItem,
  DescriptionListProps,
  TimelineItem,
  TimelineProps,
} from './display';
export type { ProgressProps, SpinnerProps, SkeletonProps, BannerProps } from './feedback';
export type { TabItem, TabsProps } from './tabs';
export type { PageHeaderProps } from './page-header';
export type { DataTableColumn, DataTableProps, DataTableSort, DataTableSortValue } from './data-table';
export type { CommandItem, CommandPaletteProps } from './command-palette';
export type {
  BarChartProps,
  BarListItem,
  BarListProps,
  CartesianChartProps,
  ChartBaseProps,
  ChartFormat,
  ChartRow,
  ChartSeries,
  ChartValue,
  DonutChartProps,
  DonutDatum,
  GaugeProps,
  LineChartProps,
  SparklineProps,
} from './charts';
export type { ScatterChartProps, ScatterPoint, ScatterSeries } from './scatter-chart';
export type { RadarChartProps } from './radar-chart';
export type { HeatmapProps } from './heatmap';
export type { WaterfallChartProps, WaterfallDatum } from './waterfall-chart';
export type { ParetoChartProps, ParetoDatum } from './pareto-chart';
export type { FunnelChartProps, FunnelStep } from './funnel-chart';
export type { FishboneDiagramProps, FishboneCategory, FishboneCause } from './fishbone-diagram';
export type { GanttChartProps, GanttTask } from './gantt-chart';
export type { CarouselItem, CarouselProps } from './carousel';
export type {
  ChatAuthor,
  ChatComposerProps,
  ChatMessage,
  ChatSuggestion,
  ChatSuggestionsProps,
  ChatThreadProps,
  TypingIndicatorProps,
} from './chat';
export type { ChatWidgetProps } from './chat-widget';
export type { ScrollAreaProps, PageScrollbarProps, ScrollbarVisibility } from './scroll-area';
export type { ToolbarProps, ToolbarGroupProps } from './toolbar';
export type { SplitPaneProps } from './split-pane';
export type { BottomNavProps, BottomNavItem } from './bottom-nav';
export type { VirtualListProps, VirtualListHandle } from './virtual-list';
export type { SortableListProps, SortableMove } from './sortable';
export type { KanbanBoardProps, KanbanColumn, KanbanMove } from './kanban';
export type { SchedulerProps, SchedulerEvent, SchedulerView, SchedulerSlot, SchedulerChange } from './scheduler';
export type { FileBrowserProps, FileBrowserView, FileEntry } from './file-browser';
export type { UploadListProps, UploadItem, UploadStatus } from './upload-list';
export type { ParseCsvOptions, ToCsvOptions, ReadCsvOptions, CsvValue } from './csv';
export type { AccordionItem, AccordionProps } from './disclosure';
export type { TooltipProps, PopoverProps, MenuItem, MenuSeparator, MenuGroup, MenuEntry, MenuProps, ContextMenuProps } from './overlay';
export type { BreadcrumbItem, BreadcrumbsProps, PaginationProps, StepItem, StepsProps } from './navigation';
export type { Site, SiteLinkProps, SiteLinks, SiteNavLink, SiteFooterColumn, SiteProviderProps } from './templates/site';
export type { SiteLayoutProps } from './templates/site-layout';
export type { AppShellProps, AppNavSection, AppNavItem, AppAccount } from './templates/app-shell';
export type {
  SettingsPageProps,
  SettingsSectionProps,
  SettingsProfile,
  SettingsPassword,
  SettingsTwoFactor,
  SettingsSession,
  SettingsSessions,
  SettingsDeleteAccount,
} from './templates/settings';
export type { MembersPageProps, WorkspaceMember, MemberRole, MemberInvitation, MemberInviteValues } from './templates/members';
export type { BillingPageProps, BillingPlan, BillingStatus, BillingUsage, BillingPaymentMethod, BillingInvoice } from './templates/billing';
export type { OnboardingPageProps, OnboardingStep } from './templates/onboarding';
export type { InviteAcceptPageProps } from './templates/invite';
export type { ChatPageProps, ChatConversation, AssistantPageProps, AssistantThread } from './templates/conversations';
export type { MailboxPageProps, MailFolder, MailMessage, MailAddress, MailAttachment, MailComposeValues } from './templates/mailbox';
export type {
  DocumentSection,
  DocumentPageProps,
  FaqItem,
  FaqPageProps,
  PricingPlan,
  PricingComparisonRow,
  PricingPageProps,
  ContactValues,
  ContactPageProps,
  ChangelogTag,
  ChangelogEntry,
  ChangelogPageProps,
} from './templates/public';
export type { AuthLayoutProps, StatusLayoutProps } from './templates/layouts';
export type {
  AuthProvider,
  PasskeyHandler,
  SignInPageProps,
  SignInValues,
  SignUpPageProps,
  SignUpValues,
  ForgotPasswordPageProps,
  ResetPasswordPageProps,
  TwoFactorPageProps,
  TwoFactorSetupPageProps,
  VerifyEmailPageProps,
  SignOutPageProps,
} from './templates/auth';
export type { AuthDialogProps, AuthDialogMode } from './templates/auth-dialog';
export type { EmailFirstPageProps, EmailFirstNext, MagicLinkPageProps, PhoneSignInPageProps } from './templates/passwordless';
export type { QuickSignUpPageProps, RegistrationWizardPageProps, RegistrationStep, GuestAccountCardProps } from './templates/registration';
export type { PasskeyPromptPageProps, AccountChooserPageProps, RememberedAccount, ReauthDialogProps } from './templates/session';
export type {
  Answer,
  OccupationFieldProps,
  PurposeFieldProps,
  PepsFieldProps,
  UsPerson,
  UsPersonFieldProps,
  TaxResidency,
  TaxResidencyFieldProps,
  DeclarationFieldProps,
  MyNumberFieldProps,
  CompanyInfo,
  CompanyFieldsProps,
  IdentityMethodFieldProps,
  GuardianConsent,
  GuardianFieldsProps,
  MarketingConsentFieldProps,
} from './templates/registration-fields';
export type {
  RegistrationPresetPageProps,
  RegistrationValues,
  InvestmentProfile,
  Employment,
  Occupancy,
  EmergencyContact,
} from './templates/registration-preset-page';
export type { RegistrationPreset, RegistrationPresetStep, RegistrationFieldKey, LawReference } from './templates/registration-presets';
export type {
  RegistrationLabels,
  RegistrationPresetId,
  RegistrationStepId,
  LawId,
  Occupation,
  PurposeKind,
  IdentityMethod,
  IdentityRegime,
} from './templates/registration-labels';
export type {
  OrderReviewPageProps,
  OrderItem,
  OrderAmount,
  OrderSubscription,
  OrderReviewSection,
  CancelSubscriptionPageProps,
  CancelReason,
  RetentionOffer,
} from './templates/commerce';
export type { CookieConsentProps, CookieConsentValue, ConsentCategory, ExternalTransmissionListProps, ExternalTransmission } from './templates/consent';
export type { ApiKeysPageProps, ApiKey, ApiKeyScope, ApiKeyCreateValues, ApiKeyCreateResult } from './templates/api-keys';
export type { AuditLogPageProps, AuditEvent, AuditLogQuery } from './templates/audit-log';
export type {
  NotificationSettingsPageProps,
  NotificationChannel,
  NotificationTopic,
  NotificationSettingsValue,
  QuietHours,
} from './templates/notification-settings';
export type {
  ServiceStatusPageProps,
  ServiceStatus,
  ServiceDay,
  ServiceComponent,
  ServiceIncident,
  IncidentUpdate,
  IncidentStage,
} from './templates/service-status';
export type { SearchPageProps, SearchResult, SearchFacet, SearchFacetOption, SearchQuery } from './templates/search';
export type {
  ProductListPageProps,
  ProductListQuery,
  ProductDetailPageProps,
  ShopProduct,
  ProductRating,
  ProductOptionGroup,
  ProductOptionValues,
  ProductReview,
  ProductStock,
} from './templates/shop';
export type { CartPageProps, CartLine, CartCoupon } from './templates/cart';
export type { CheckoutPageProps, CheckoutMethod, CheckoutSavedAddress, CheckoutValues } from './templates/checkout';
export type { OrderDetailPageProps, OrderProgress, OrderShipment } from './templates/order-detail';
export type { InvoicePageProps, InvoiceParty, InvoiceIssuer, InvoiceItem, InvoiceTax } from './templates/invoice';
export type {
  BookingPageProps,
  BookingService,
  BookingStaff,
  BookingValues,
  BookingDetailPageProps,
  BookingPlace,
  BookingCalendarEvent,
} from './templates/booking';
export type { ArticleListPageProps, ArticlePageProps, ArticleAuthor, ArticleSummary, ArticleTopic, ArticleCover } from './templates/articles';
export type { DocsPageProps, DocsNavItem, DocsNavSection } from './templates/docs';
export type { PagerLink } from './templates/reading-parts';
export type { ReactionButtonProps, PostProps, PostAuthor, PostImage, CommentThreadProps, ThreadComment } from './community';
export type {
  FeedPageProps,
  PostDetailPageProps,
  ProfilePageProps,
  CommunityPost,
  CommunityView,
  PostHandlers,
  ProfileUser,
  ProfileDetail,
  ProfileStat,
} from './templates/community';
export type { ResourceListPageProps, ResourceQuery, ResourceView, ResourceFilter, ResourceFilterValue } from './templates/resource-list';
export type { ResourceDetailPageProps, ResourceSection } from './templates/resource-detail';
export type { ResourceFormPageProps, ResourceFormSection } from './templates/resource-form';
export type { DashboardPageProps, DashboardStat, DashboardWidget, DashboardLayout } from './templates/dashboard';
export type { FileManagerPageProps, FileFolder } from './templates/file-manager';
export type { ImportPageProps, ImportField, ImportRow, ImportFailure, ImportResult } from './templates/import';
export type { ErrorPageProps, MaintenancePageProps, MaintenanceUpdate } from './templates/status';
export type { ErrorStatus, TemplateLabels } from './templates/labels';
export type { SubmitResult } from './templates/form';
export type { ModalFileDropProps } from './file-drop';
export type { ModalChartProps } from './chart';
export type { ConfirmOptions, ModalsApi } from './imperative';
export type { GassanLabels, GassanProviderProps } from './labels';
export type { LineBreakMode, PhraseProps } from './phrase';

/* ------------------------------------------------------------------ internals */

export { useBlockers, selectBlockers, useModalContext } from './context';
export type { ModalContextValue, ModalIds, GateContextValue, SelectBlockersOptions } from './context';
export { shouldDismissBySwipe } from './internal/swipe';
export {
  resolveDetents,
  snapToDetent,
  detentIndexOf,
  detentHeight,
  DETENT_FRACTION,
} from './internal/detent';
export type { DetentToken, SnapInput, SnapResult } from './internal/detent';
export type { SwipeDecisionInput } from './internal/swipe';

/* ----------------------------------------------------------------- namespace */

/**
 * 名前空間つきの入口。
 *
 * <Modal.Root> のほうが構造を読み取りやすいので、こちらを主として案内する。
 * バンドルサイズを 1 バイト単位で詰めたい場合は、個別の named export を使う。
 */
export const Modal = {
  Root: ModalRoot,
  Header: ModalHeader,
  Controls: ModalControls,
  Back: ModalBack,
  Close: ModalClose,
  Indicator: ModalIndicator,
  Title: ModalTitle,
  Description: ModalDescription,
  Body: ModalBody,
  Section: ModalSection,
  Footer: ModalFooter,
  Button: ModalButton,
  Gate: ModalGate,
  Consent: ModalConsent,
  GateStatus: ModalGateStatus,
  Media: ModalMedia,
  Gallery: ModalGallery,
  Field: ModalField,
  Fieldset: ModalFieldset,
  Input: ModalInput,
  PasswordInput: ModalPasswordInput,
  SearchInput: ModalSearchInput,
  Textarea: ModalTextarea,
  NumberField: ModalNumberField,
  CodeInput: ModalCodeInput,
  Checkbox: ModalCheckbox,
  CheckboxGroup: ModalCheckboxGroup,
  RadioGroup: ModalRadioGroup,
  Segmented: ModalSegmented,
  Rating: ModalRating,
  Slider: ModalSlider,
  RangeSlider: ModalRangeSlider,
  Select: ModalSelect,
  Combobox: ModalCombobox,
  MultiSelect: ModalMultiSelect,
  DatePicker: ModalDatePicker,
  DateTimePicker: ModalDateTimePicker,
  DateRangePicker: ModalDateRangePicker,
  Calendar: ModalCalendar,
  RangeCalendar: ModalRangeCalendar,
  TimePicker: ModalTimePicker,
  ColorPicker: ModalColorPicker,
  TagInput: ModalTagInput,
  PasswordStrength: ModalPasswordStrength,
  NativeSelect: ModalNativeSelect,
  EmailInput: ModalEmailInput,
  FileDrop: ModalFileDrop,
  Chips: ModalChips,
  Switch: ModalSwitch,
  Table: ModalTable,
  Chart: ModalChart,
  Alert: ModalAlert,
  Handle: ModalHandle,
} as const;
