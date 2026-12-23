import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import { Avatar } from '../display';
import { Icon } from '../internal/icons';
import { domPassthrough, type DataAttributes } from '../internal/passthrough';
import { usePhrase } from '../phrase';
import { EmailForm } from './auth-parts';
import { landingLabels, waitlistLabels } from './labels';
import { WithSiteLayout, type PublicPage } from './site-layout';
import { SiteButtonLink, SiteLink, useTemplateLabels } from './site';

const cx = (base: string, extra?: string): string => (extra ? `${base} ${extra}` : base);

/** ボタンの見た目のリンク（文字と行き先）。 */
export interface LandingAction {
  label: string;
  href: string;
}

interface ActionsProps {
  primary?: LandingAction;
  secondary?: LandingAction;
  note?: ReactNode;
  children?: ReactNode;
}

/** ボタンの並び → 差し込んだもの（フォームなど）→ 注記。ヒーローと、行動を促す節で同じ。 */
function Actions({ primary, secondary, note, children }: ActionsProps): ReactNode {
  const phrase = usePhrase();
  return (
    <>
      {primary || secondary ? (
        <div className="g-landing-actions">
          {primary ? (
            <SiteButtonLink href={primary.href} variant="primary">
              {primary.label}
            </SiteButtonLink>
          ) : null}
          {secondary ? <SiteButtonLink href={secondary.href}>{secondary.label}</SiteButtonLink> : null}
        </div>
      ) : null}
      {children ? <div className="g-landing-slot">{children}</div> : null}
      {note ? <p className="g-landing-note">{phrase(note)}</p> : null}
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* HeroSection                                                                 */
/* -------------------------------------------------------------------------- */

export interface HeroSectionProps extends DataAttributes {
  /** 見出しの上の短い言葉（「新機能」「ベータ版」）。 */
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** いちばん押してほしい行き先（primary のボタン。1 画面に 1 つ）。 */
  primary?: LandingAction;
  /** 2 つ目の行き先（「デモを見る」「資料を読む」）。 */
  secondary?: LandingAction;
  /** ボタンの下の小さな注記（「クレジットカードは要りません」）。 */
  note?: ReactNode;
  /** 製品の画面の絵や動画。絵の代わりの文（alt）は、渡す側で付ける。 */
  media?: ReactNode;
  /** 'center'（既定）は文を中央に寄せて絵を下に置く。'split' は、器が広いときに絵を文の横に置く。 */
  variant?: 'center' | 'split';
  /** 見出しの段。既定 1（ページの見出し）。ページの見出しが別にあるなら 2。 */
  headingLevel?: 1 | 2;
  /** ボタンの下に置くもの（順番待ちのフォームなど）。 */
  children?: ReactNode;
  className?: string;
}

/**
 * ヒーロー（ページのいちばん上の、製品をひとことで伝える節）。P-60。
 *
 * 短い言葉 → 見出し（h1）→ 説明 → ボタン（primary は 1 つ）→ 注記 → 絵 の順に、読む順のまま並べる。
 * 形は器の幅で決める（'split' でも、狭い器では絵が文の下へ回る）。
 */
export function HeroSection({
  eyebrow,
  title,
  description,
  primary,
  secondary,
  note,
  media,
  variant = 'center',
  headingLevel = 1,
  children,
  className,
  ...rest
}: HeroSectionProps): ReactNode {
  const phrase = usePhrase();
  const Heading = `h${String(headingLevel)}` as 'h1';
  return (
    <div {...domPassthrough(rest, 'HeroSection')} className={cx('g-hero', className)} data-variant={variant}>
      <div className="g-hero-inner">
        <div className="g-hero-text">
          {eyebrow ? <p className="g-landing-eyebrow">{phrase(eyebrow)}</p> : null}
          <Heading className="g-hero-title">{phrase(title)}</Heading>
          {description ? <p className="g-hero-description">{phrase(description)}</p> : null}
          <Actions primary={primary} secondary={secondary} note={note}>
            {children}
          </Actions>
        </div>
        {media ? <div className="g-hero-media">{media}</div> : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 節の見出し                                                                  */
/* -------------------------------------------------------------------------- */

/** 機能・事例・行動を促す節に共通の props。 */
export interface LandingSectionProps extends DataAttributes {
  /** 見出しの上の短い言葉。 */
  eyebrow?: ReactNode;
  /** 節の見出し。節（section）の名前にもなる。 */
  title: ReactNode;
  description?: ReactNode;
  /** 見出しの段。既定 2。 */
  headingLevel?: 2 | 3;
  className?: string;
}

function SectionHeader({ id, eyebrow, title, description, headingLevel = 2 }: Pick<LandingSectionProps, 'eyebrow' | 'title' | 'description' | 'headingLevel'> & { id: string }): ReactNode {
  const phrase = usePhrase();
  const Heading = `h${String(headingLevel)}` as 'h2';
  return (
    <div className="g-landing-header">
      {eyebrow ? <p className="g-landing-eyebrow">{phrase(eyebrow)}</p> : null}
      <Heading id={id} className="g-landing-title">
        {phrase(title)}
      </Heading>
      {description ? <p className="g-landing-description">{phrase(description)}</p> : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* FeatureSection                                                              */
/* -------------------------------------------------------------------------- */

export interface LandingFeature {
  /** 省略すると、題を key にする。 */
  id?: string;
  /** 飾りの印（読み上げない）。 */
  icon?: ReactNode;
  title: string;
  description: ReactNode;
  /** くわしいページ。渡すと、題がリンクになる（「くわしく見る」を並べない。行き先が名前で分かる）。 */
  href?: string;
}

export interface FeatureSectionProps extends LandingSectionProps {
  features: readonly LandingFeature[];
  /** 器が広いときの列の数。既定 3。狭い器では 2 列、1 列と減る。 */
  columns?: 2 | 3 | 4;
}

/**
 * 機能の節。P-61。
 *
 * 見出しと、機能の一覧（ul）。機能は、印（飾り）・題（節の見出しの 1 つ下の段）・説明。
 * くわしいページがあれば題をリンクにする（同じ「くわしく見る」を機能の数だけ並べない）。
 */
export function FeatureSection({ features, columns = 3, eyebrow, title, description, headingLevel = 2, className, ...rest }: FeatureSectionProps): ReactNode {
  const phrase = usePhrase();
  const titleId = useId();
  const ItemHeading = `h${String(headingLevel + 1)}` as 'h3';
  return (
    <section {...domPassthrough(rest, 'FeatureSection')} className={cx('g-features', className)} aria-labelledby={titleId}>
      <SectionHeader id={titleId} eyebrow={eyebrow} title={title} description={description} headingLevel={headingLevel} />
      <ul className="g-feature-list" data-cols={columns}>
        {features.map((feature) => (
          <li key={feature.id ?? feature.title} className="g-feature">
            {feature.icon ? (
              <span className="g-feature-icon" aria-hidden="true">
                {feature.icon}
              </span>
            ) : null}
            <ItemHeading className="g-feature-title">{feature.href ? <SiteLink href={feature.href}>{phrase(feature.title)}</SiteLink> : phrase(feature.title)}</ItemHeading>
            <p className="g-feature-description">{phrase(feature.description)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* TestimonialSection                                                          */
/* -------------------------------------------------------------------------- */

export interface LandingLogo {
  /** 会社や製品の名前。絵の代わりの文になる。絵が無ければ、名前を文字で出す。 */
  name: string;
  src?: string;
  href?: string;
}

export interface Testimonial {
  /** 省略すると、名前を key にする。 */
  id?: string;
  quote: ReactNode;
  /** 話した人の名前。 */
  name: string;
  /** 肩書きと会社（「デザイン責任者、Atlas 株式会社」）。 */
  role?: ReactNode;
  avatar?: string;
  /** 事例のページ（「Atlas の事例を読む」）。文字で、どの事例かが分かるようにする。 */
  link?: LandingAction;
}

export interface TestimonialSectionProps extends LandingSectionProps {
  testimonials: readonly Testimonial[];
  /** 使っている会社のロゴ。声の前に並べる。 */
  logos?: readonly LandingLogo[];
  /** ロゴの並びの名前。既定は「ご利用いただいている企業」。 */
  logosLabel?: string;
}

const LANDING_LABELS = { landing: landingLabels } as const;

/**
 * 事例の節（お客様の声と、使っている会社のロゴ）。P-62。
 *
 * 声は figure で、言葉は blockquote、話した人は figcaption。アバターは飾り（名前が横に出ている）。
 * ロゴは名前のある一覧で、絵の代わりの文は会社の名前。
 */
export function TestimonialSection({ testimonials, logos, logosLabel, eyebrow, title, description, headingLevel = 2, className, ...rest }: TestimonialSectionProps): ReactNode {
  const labels = useTemplateLabels(LANDING_LABELS);
  const phrase = usePhrase();
  const titleId = useId();
  return (
    <section {...domPassthrough(rest, 'TestimonialSection')} className={cx('g-testimonials', className)} aria-labelledby={titleId}>
      <SectionHeader id={titleId} eyebrow={eyebrow} title={title} description={description} headingLevel={headingLevel} />
      {logos && logos.length > 0 ? (
        <ul className="g-logos" aria-label={logosLabel ?? labels.landing.logos}>
          {logos.map((logo) => {
            const mark = logo.src ? <img src={logo.src} alt={logo.name} loading="lazy" /> : <span className="g-logo-name">{logo.name}</span>;
            return <li key={logo.name}>{logo.href ? <SiteLink href={logo.href}>{mark}</SiteLink> : mark}</li>;
          })}
        </ul>
      ) : null}
      <ul className="g-testimonial-list" data-single={testimonials.length === 1 ? '' : undefined}>
        {testimonials.map((item) => (
          <li key={item.id ?? item.name}>
            <figure className="g-testimonial">
              <blockquote className="g-testimonial-quote">
                <p>{phrase(item.quote)}</p>
              </blockquote>
              <figcaption className="g-testimonial-by">
                <span className="g-testimonial-avatar" aria-hidden="true">
                  <Avatar name={item.name} src={item.avatar} />
                </span>
                <span className="g-testimonial-who">
                  <span className="g-testimonial-name">{item.name}</span>
                  {item.role ? <span className="g-testimonial-role">{phrase(item.role)}</span> : null}
                </span>
              </figcaption>
              {item.link ? (
                <p className="g-testimonial-link">
                  <SiteLink href={item.link.href}>{phrase(item.link.label)}</SiteLink>
                </p>
              ) : null}
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* CtaSection                                                                  */
/* -------------------------------------------------------------------------- */

export interface CtaSectionProps extends LandingSectionProps {
  /** いちばん押してほしい行き先。 */
  primary?: LandingAction;
  secondary?: LandingAction;
  /** ボタンの下の小さな注記。 */
  note?: ReactNode;
  /** ボタンの下に置くもの（順番待ちのフォームなど）。 */
  children?: ReactNode;
}

/**
 * 行動を促す節（ページの終わりの、もう一度の誘い）。P-63。
 *
 * 控えめな地の面に、見出し・説明・ボタンを中央に寄せて置く。枠や太い線では囲まない。
 */
export function CtaSection({ primary, secondary, note, children, eyebrow, title, description, headingLevel = 2, className, ...rest }: CtaSectionProps): ReactNode {
  const titleId = useId();
  return (
    <section {...domPassthrough(rest, 'CtaSection')} className={cx('g-cta', className)} aria-labelledby={titleId}>
      <div className="g-cta-panel">
        <SectionHeader id={titleId} eyebrow={eyebrow} title={title} description={description} headingLevel={headingLevel} />
        <Actions primary={primary} secondary={secondary} note={note}>
          {children}
        </Actions>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* WaitlistForm / WaitlistPage                                                 */
/* -------------------------------------------------------------------------- */

/** 登録の結果。失敗なら error。順番が分かるなら position（1 から）。 */
export type WaitlistResult = void | { error?: ReactNode; position?: number };

export interface WaitlistFormProps extends DataAttributes {
  /** メールアドレスを受け取り、順番待ちに登録する。 */
  onSubmit: (values: { email: string }) => WaitlistResult | Promise<WaitlistResult>;
  /** 規約とプライバシーポリシーへの同意を求める。既定 true。 */
  consent?: boolean;
  /** いま登録している人の数。渡すと、フォームの下に出す。 */
  count?: number;
  /** お知らせのメールの送り主。渡すと、携帯会社のメールへの注意を出す。 */
  sender?: string;
  /** 登録が済んだ後に置くもの（紹介のリンクなど）。 */
  done?: ReactNode;
  className?: string;
}

const WAITLIST_LABELS = { waitlist: waitlistLabels } as const;

/**
 * 順番待ちの登録のフォーム。P-64。
 *
 * 聞くのはメールアドレス（と同意）だけ。登録できたら、フォームを結果（送り先と、分かるなら順番）に差し替え、
 * そこへフォーカスを移す。ヒーローや、行動を促す節の中にも置ける。
 */
export function WaitlistForm({ onSubmit, consent = true, count, sender, done, className, ...rest }: WaitlistFormProps): ReactNode {
  const labels = useTemplateLabels(WAITLIST_LABELS);
  const phrase = usePhrase();
  const { waitlist } = labels;
  const [joined, setJoined] = useState<string | null>(null);
  const [position, setPosition] = useState<number | undefined>(undefined);
  const doneRef = useRef<HTMLDivElement>(null);
  const number = new Intl.NumberFormat(labels.locale);
  useEffect(() => {
    if (joined !== null) doneRef.current?.focus();
  }, [joined]);
  const data = domPassthrough(rest, 'WaitlistForm');

  if (joined !== null) {
    return (
      <div {...data} ref={doneRef} className={cx('g-waitlist g-waitlist-done', className)} tabIndex={-1}>
        <p className="g-waitlist-done-title">
          <Icon name="check" className="g-waitlist-check" />
          <span>{phrase(waitlist.doneTitle)}</span>
        </p>
        <p className="g-waitlist-done-description">{phrase(waitlist.doneDescription(joined))}</p>
        {position !== undefined ? <p className="g-waitlist-position">{phrase(waitlist.position(number.format(position)))}</p> : null}
        {done}
      </div>
    );
  }
  return (
    <div {...data} className={cx('g-waitlist', className)}>
      <EmailForm
        onSubmit={async (values) => {
          const result = await onSubmit(values);
          setPosition(result?.position);
          return result;
        }}
        onSent={setJoined}
        submit={waitlist.submit}
        sender={sender}
        consent={consent}
      />
      {count !== undefined ? <p className="g-waitlist-count">{phrase(waitlist.joined(number.format(count)))}</p> : null}
    </div>
  );
}

export interface WaitlistPageProps extends PublicPage, Omit<WaitlistFormProps, 'className'> {
  /** フォームの下に置くもの（登録すると何が起きるか、など）。 */
  children?: ReactNode;
}

/**
 * 順番待ち（公開の前や、招待制の間の登録）のページ。P-64。
 *
 * 見出し・説明・登録のフォーム。登録できたら、フォームが結果に替わる（見出しは、そのまま残る）。
 */
export function WaitlistPage({ onSubmit, consent, count, sender, done, children, title, description, layout = true, className, ...rest }: WaitlistPageProps): ReactNode {
  const labels = useTemplateLabels(WAITLIST_LABELS);
  const phrase = usePhrase();
  return (
    <WithSiteLayout layout={layout} className={className} data={domPassthrough(rest, 'WaitlistPage')}>
      <div className="g-waitlist-page">
        <header className="g-public-header">
          <h1 className="g-public-title">{phrase(title ?? labels.waitlist.title)}</h1>
          <p className="g-public-description">{phrase(description ?? labels.waitlist.description)}</p>
        </header>
        <WaitlistForm onSubmit={onSubmit} consent={consent} count={count} sender={sender} done={done} />
        {children}
      </div>
    </WithSiteLayout>
  );
}
