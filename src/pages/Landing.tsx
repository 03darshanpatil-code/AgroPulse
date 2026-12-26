import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Languages,
  LineChart,
  MapPin,
  MapPinned,
  Menu,
  PhoneCall,
  SearchX,
  ShieldCheck,
  Sprout,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { buttonClasses } from '../components/ui/Button';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import { Logo } from '../components/ui/Logo';

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  description,
  light = false,
  center = true,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  light?: boolean;
  center?: boolean;
}) {
  return (
    <div className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-xl'}>
      <p className={light ? 'eyebrow text-lime-300' : 'eyebrow'}>{eyebrow}</p>
      <h2
        className={`mt-3 text-balance text-3xl font-extrabold tracking-tight sm:text-4xl ${
          light ? 'text-white' : 'text-ink'
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-[15px] leading-relaxed sm:text-base ${
            center ? 'text-center' : 'text-left'
          } ${light ? 'text-white/70' : 'text-muted'}`}
        >
          {description}
        </p>
      )}
    </div>
  );
}

const CHALLENGE_ICONS: { Icon: LucideIcon; tone: string }[] = [
  { Icon: SearchX, tone: 'bg-amber-50 text-amber-700' },
  { Icon: ClipboardList, tone: 'bg-sky-50 text-sky-700' },
  { Icon: TrendingDown, tone: 'bg-rose-50 text-rose-700' },
  { Icon: MapPinned, tone: 'bg-primary-50 text-primary' },
];

const HELP_ICONS: { Icon: LucideIcon; tone: string }[] = [
  { Icon: Users, tone: 'bg-primary-50 text-primary' },
  { Icon: ClipboardList, tone: 'bg-amber-50 text-amber-700' },
  { Icon: Sprout, tone: 'bg-accent-light text-accent-dark' },
  { Icon: LineChart, tone: 'bg-sky-50 text-sky-700' },
];

const FEATURE_CARDS: { titleKey: string; descKey: string; Icon: LucideIcon }[] = [
  { titleKey: 'landing.feature1Title', descKey: 'landing.feature1Desc', Icon: Users },
  { titleKey: 'landing.feature2Title', descKey: 'landing.feature2Desc', Icon: Sprout },
  { titleKey: 'landing.feature3Title', descKey: 'landing.feature3Desc', Icon: UserPlus },
  { titleKey: 'landing.feature4Title', descKey: 'landing.feature4Desc', Icon: LineChart },
  { titleKey: 'landing.feature5Title', descKey: 'landing.feature5Desc', Icon: MapPin },
  { titleKey: 'landing.feature6Title', descKey: 'landing.feature6Desc', Icon: Languages },
];

const TRUST_ITEMS: { key: string; Icon: LucideIcon }[] = [
  { key: 'landing.trust1', Icon: PhoneCall },
  { key: 'landing.trust2', Icon: ShieldCheck },
  { key: 'landing.trust3', Icon: Languages },
  { key: 'landing.trust4', Icon: Sprout },
];

const ABOUT_POINTS = [
  'landing.aboutPoint1',
  'landing.aboutPoint2',
  'landing.aboutPoint3',
  'landing.aboutPoint4',
];

export default function Landing() {
  const { t } = useTranslation();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const navLinks = [
    { href: '/#home', label: t('nav.home') },
    { href: '/#about', label: t('nav.about') },
    { href: '/#features', label: t('nav.features') },
    { href: '/#how-it-works', label: t('nav.howItWorks') },
  ];

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-surface">
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'border-b border-line bg-white/95 shadow-sm backdrop-blur'
            : 'border-b border-transparent bg-surface/90 backdrop-blur'
        }`}
      >
        <div className="container-page flex h-16 items-center justify-between gap-3 lg:h-[72px]">
          <Link
            to="/"
            className="rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            aria-label="AgroPulse"
          >
            <Logo />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label={t('nav.menu')}>
            {navLinks.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-primary-50 hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitcher
              className="hidden md:inline-flex"
              selectClassName="w-[7.25rem]"
            />
            <Link
              to="/login"
              className={buttonClasses({
                variant: 'ghost',
                size: 'sm',
                className: 'hidden md:inline-flex',
              })}
            >
              {t('nav.login')}
            </Link>
            <Link
              to="/register"
              className={buttonClasses({
                variant: 'primary',
                size: 'sm',
                className: 'hidden sm:inline-flex',
              })}
            >
              {t('nav.getStarted')}
            </Link>
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="rounded-xl p-2 text-ink transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 lg:hidden"
              aria-label={menuOpen ? t('layout.closeMenu') : t('layout.openMenu')}
              aria-expanded={menuOpen}
              aria-controls="landing-mobile-menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              id="landing-mobile-menu"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="overflow-hidden border-t border-line bg-white lg:hidden"
            >
              <div className="container-page space-y-1 py-4">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    onClick={closeMenu}
                    className="block rounded-xl px-3 py-3 text-sm font-semibold text-ink transition hover:bg-primary-50"
                  >
                    {link.label}
                  </Link>
                ))}
                <div className="flex items-center justify-between gap-3 rounded-xl bg-surface px-3 py-2.5">
                  <span className="text-sm font-semibold text-muted">{t('common.language')}</span>
                  <LanguageSwitcher selectClassName="w-[8rem]" />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className={buttonClasses({ variant: 'secondary', size: 'md', fullWidth: true })}
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={closeMenu}
                    className={buttonClasses({ variant: 'primary', size: 'md', fullWidth: true })}
                  >
                    {t('nav.getStarted')}
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Hero */}
        <section id="home" className="relative scroll-mt-24 overflow-hidden">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(22,101,52,0.07)_1px,transparent_1px)] [background-size:22px_22px]"
            aria-hidden="true"
          />
          <div className="container-page relative grid items-center gap-12 py-10 sm:py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-12 lg:py-20 xl:py-24">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0"
            >
              <p className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-primary shadow-sm">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {t('landing.badge')}
              </p>

              <h1 className="mt-5 text-balance text-[2.35rem] font-extrabold leading-[1.06] tracking-tight text-ink sm:text-5xl xl:text-[4rem]">
                {t('landing.titleTop')}{' '}
                <span className="relative inline-block text-primary">
                  {t('landing.titleHighlight')}
                  <svg
                    viewBox="0 0 320 14"
                    preserveAspectRatio="none"
                    className="absolute -bottom-2 left-0 h-2.5 w-full text-accent sm:h-3"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 10C82 3 190 2 316 7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                {t('landing.description')}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/register"
                  className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full sm:w-auto' })}
                >
                  {t('landing.getStarted')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/#features"
                  className={buttonClasses({ variant: 'secondary', size: 'lg', className: 'w-full sm:w-auto' })}
                >
                  {t('landing.exploreFeatures')}
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5">
                {TRUST_ITEMS.slice(0, 3).map(({ key, Icon }) => (
                  <span key={key} className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 sm:text-sm">
                    <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    {t(key)}
                  </span>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative mx-auto w-full max-w-[560px] pb-10 sm:pb-8 lg:max-w-none"
            >
              <div
                className="absolute -right-8 -top-8 h-36 w-36 rounded-full bg-accent/30 blur-2xl"
                aria-hidden="true"
              />
              <div className="absolute -bottom-2 -left-5 hidden h-28 w-28 rounded-3xl border-[10px] border-primary-100 sm:block" aria-hidden="true" />

              <div className="relative overflow-hidden rounded-[2rem] border-[5px] border-white bg-primary-100 shadow-lift sm:rounded-[2.5rem]">
                <img
                  src="/images/hero.jpg"
                  alt={t('landing.heroAlt')}
                  className="aspect-[5/4] w-full object-cover"
                  loading="eager"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-primary-900/35 via-transparent to-transparent"
                  aria-hidden="true"
                />
              </div>

              <div className="absolute left-3 top-4 z-10 hidden max-w-[16rem] items-center gap-2 rounded-full border border-white/40 bg-white/95 px-3.5 py-2 text-[11px] font-semibold text-ink shadow-card backdrop-blur sm:inline-flex lg:top-5 lg:left-5">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>{t('landing.previewPilot')}</span>
              </div>

              <div className="absolute right-2 top-4 z-10 w-[10.5rem] rounded-2xl border border-line bg-white/95 p-3 shadow-card backdrop-blur sm:right-3 sm:top-auto sm:bottom-24 sm:w-[13rem] sm:p-3.5 lg:right-[-1rem]">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-light text-accent-dark">
                    <TrendingUp className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                    {t('landing.previewMarket')}
                  </p>
                </div>
                <p className="mt-2.5 text-sm font-bold leading-snug text-ink">
                  {t('landing.previewMarketCrop')}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                  {t('common.sampleData')}
                </p>
              </div>

              <div className="absolute bottom-0 left-2 z-10 w-[13.5rem] rounded-2xl border border-line bg-white p-3.5 shadow-card sm:bottom-6 sm:left-[-1.25rem] sm:w-[16rem] sm:p-4 lg:left-[-2rem]">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary">
                      <Users className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                      {t('landing.previewBuyer')}
                    </p>
                  </div>
                </div>
                <p className="mt-2.5 text-sm font-bold leading-snug text-ink">
                  {t('landing.previewCrop')}
                </p>
                <p className="mt-1 text-xs font-semibold text-primary">{t('landing.previewPrice')}</p>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Trust strip */}
        <section className="border-y border-line bg-white">
          <div className="container-page grid grid-cols-2 gap-x-4 gap-y-4 py-5 lg:grid-cols-4">
            {TRUST_ITEMS.map(({ key, Icon }) => (
              <div key={key} className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="text-xs font-semibold leading-snug text-ink sm:text-sm">{t(key)}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Challenges */}
        <section id="challenges" className="scroll-mt-24 py-16 sm:py-20 lg:py-24">
          <div className="container-page">
            <Reveal>
              <SectionHeading
                eyebrow={t('landing.challengesEyebrow')}
                title={t('landing.challengesTitle')}
                description={t('landing.challengesDesc')}
              />
            </Reveal>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
              {CHALLENGE_ICONS.map(({ Icon, tone }, index) => (
                <Reveal key={index} delay={index * 0.05}>
                  <article className="group relative h-full rounded-2xl border border-line bg-white p-5 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-card sm:p-6">
                    <span className="absolute right-5 top-5 text-xs font-bold text-slate-300">
                      0{index + 1}
                    </span>
                    <span className={`icon-tile ${tone}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 text-base font-bold leading-snug text-ink">
                      {t(`landing.challenge${index + 1}Title`)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {t(`landing.challenge${index + 1}Desc`)}
                    </p>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* How AgroPulse helps */}
        <section className="border-y border-line bg-white py-16 sm:py-20 lg:py-24">
          <div className="container-page grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <Reveal className="relative order-2 lg:order-1">
              <div className="relative overflow-hidden rounded-[2rem] bg-primary-50 shadow-card">
                <img
                  src="/images/about.jpg"
                  alt={t('landing.helpsImageAlt')}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="absolute -bottom-5 left-4 right-4 flex items-center gap-3 rounded-2xl border border-line bg-white/95 p-3.5 shadow-card backdrop-blur sm:left-6 sm:right-auto sm:max-w-xs">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-lime-300">
                  <Sprout className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="text-sm font-bold leading-snug text-ink">
                  {t('landing.helpsImageOverlay')}
                </p>
              </div>
            </Reveal>

            <Reveal className="order-1 lg:order-2 lg:pt-0" delay={0.08}>
              <SectionHeading
                eyebrow={t('landing.helpsEyebrow')}
                title={t('landing.helpsTitle')}
                description={t('landing.helpsDesc')}
                center={false}
              />
              <div className="mt-8 space-y-5">
                {HELP_ICONS.map(({ Icon, tone }, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <span className={`icon-tile ${tone}`}>
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold leading-snug text-ink">
                        {t(`landing.help${index + 1}Title`)}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {t(`landing.help${index + 1}Desc`)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <Link
                to="/register"
                className={buttonClasses({ variant: 'primary', size: 'md', className: 'mt-8' })}
              >
                {t('landing.getStarted')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24 py-16 sm:py-20 lg:py-24">
          <div className="container-page">
            <Reveal>
              <SectionHeading
                eyebrow={t('landing.featuresEyebrow')}
                title={t('landing.featuresTitle')}
                description={t('landing.featuresDesc')}
              />
            </Reveal>
            <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {FEATURE_CARDS.map(({ titleKey, descKey, Icon }, index) => {
                const featured = index === 0;
                return (
                  <Reveal key={titleKey} delay={(index % 3) * 0.06}>
                    <article
                      className={`group h-full rounded-2xl border p-6 transition duration-300 hover:-translate-y-1 hover:shadow-card ${
                        featured
                          ? 'border-primary-700 bg-primary text-white shadow-lift'
                          : 'border-line bg-white shadow-soft'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className={`icon-tile ${
                            featured
                              ? 'bg-white/10 text-lime-300'
                              : index === 2
                                ? 'bg-accent-light text-accent-dark'
                                : index === 3
                                  ? 'bg-amber-50 text-amber-700'
                                  : index === 4
                                    ? 'bg-sky-50 text-sky-700'
                                    : 'bg-primary-50 text-primary'
                          }`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        {featured && (
                          <span className="rounded-full bg-lime-300/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-900">
                            {t('landing.feature1Title')}
                          </span>
                        )}
                      </div>
                      <h3
                        className={`mt-5 text-lg font-bold leading-snug ${
                          featured ? 'text-white' : 'text-ink'
                        }`}
                      >
                        {t(titleKey)}
                      </h3>
                      <p
                        className={`mt-2 text-sm leading-relaxed ${
                          featured ? 'text-primary-100/90' : 'text-muted'
                        }`}
                      >
                        {t(descKey)}
                      </p>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="relative scroll-mt-24 overflow-hidden bg-primary-900 py-16 sm:py-20 lg:py-24">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full border-[54px] border-white/[0.04]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full border-[64px] border-lime-300/[0.05]"
            aria-hidden="true"
          />
          <div className="container-page relative">
            <Reveal>
              <SectionHeading
                eyebrow={t('landing.howEyebrow')}
                title={t('landing.howTitle')}
                light
              />
            </Reveal>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-4 lg:gap-5">
              {[0, 1, 2, 3].map((index) => (
                <Reveal key={index} delay={index * 0.06}>
                  <article className="relative h-full rounded-2xl border border-white/10 bg-white/[0.06] p-5 sm:p-6">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-sm font-extrabold text-primary-900">
                      0{index + 1}
                    </span>
                    <h3 className="mt-4 text-base font-bold leading-snug text-white sm:text-lg">
                      {t(`landing.step${index + 1}Title`)}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/70">
                      {t(`landing.step${index + 1}Desc`)}
                    </p>
                  </article>
                </Reveal>
              ))}
            </div>
            <div className="mt-10 flex justify-center">
              <Link
                to="/register"
                className={buttonClasses({ variant: 'lime', size: 'lg', className: 'w-full sm:w-auto' })}
              >
                {t('landing.howCta')}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* About */}
        <section id="about" className="scroll-mt-24 py-16 sm:py-20 lg:py-24">
          <div className="container-page grid items-center gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16">
            <Reveal>
              <p className="eyebrow">{t('landing.aboutEyebrow')}</p>
              <h2 className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                {t('landing.aboutTitle')}
              </h2>
              <div className="mt-5 space-y-4 text-[15px] leading-relaxed text-slate-600">
                <p>{t('landing.aboutP1')}</p>
                <p>{t('landing.aboutP2')}</p>
                <p className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900">
                  {t('landing.aboutP3')}
                </p>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
                {ABOUT_POINTS.map((key) => (
                  <div key={key} className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    {t(key)}
                  </div>
                ))}
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/register" className={buttonClasses({ variant: 'primary', size: 'md' })}>
                  {t('landing.getStarted')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="/login" className={buttonClasses({ variant: 'secondary', size: 'md' })}>
                  {t('landing.footerLogin')}
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.08} className="relative">
              <div className="overflow-hidden rounded-[2rem] border-[5px] border-white bg-primary-100 shadow-card">
                <img
                  src="/images/farmer-woman.jpg"
                  alt={t('landing.aboutImageAlt')}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <div className="mx-4 -mt-7 flex items-start gap-3 rounded-2xl bg-primary-900 p-4 text-white shadow-card sm:mx-6">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lime-300">
                  <MapPin className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-lime-300">
                    {t('landing.aboutLocationLabel')}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold leading-snug">
                    {t('landing.aboutLocation')}
                  </p>
                </div>
                <BadgeCheck className="ml-auto hidden h-5 w-5 shrink-0 text-lime-300 sm:block" aria-hidden="true" />
              </div>
            </Reveal>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-16 sm:pb-20 lg:pb-24">
          <div className="container-page">
            <Reveal>
              <div className="relative overflow-hidden rounded-[2rem] border border-lime-200 bg-accent-light px-6 py-10 text-center sm:px-10 sm:py-12 lg:py-14">
                <div
                  className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full border-[22px] border-primary/10"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -bottom-14 -left-10 h-44 w-44 rounded-full border-[26px] border-primary/10"
                  aria-hidden="true"
                />
                <div className="relative">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-lime-300 shadow-soft">
                    <Sprout className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-balance text-3xl font-extrabold tracking-tight text-primary-900 sm:text-4xl">
                    {t('landing.ctaTitle')}
                  </h2>
                  <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-primary-800">
                    {t('landing.ctaDesc')}
                  </p>
                  <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link
                      to="/register"
                      className={buttonClasses({ variant: 'primary', size: 'lg', className: 'w-full sm:w-auto' })}
                    >
                      {t('landing.getStarted')}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/login"
                      className={buttonClasses({ variant: 'secondary', size: 'lg', className: 'w-full sm:w-auto' })}
                    >
                      {t('landing.ctaSecondary')}
                    </Link>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="bg-primary-900 text-white">
        <div className="container-page py-12 lg:py-16">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.9fr_1fr]">
            <div className="max-w-sm">
              <Logo variant="light" />
              <p className="mt-4 text-sm leading-relaxed text-white/65">{t('landing.footerAbout')}</p>
              <p className="mt-4 text-sm font-semibold text-lime-300">{t('common.tagline')}</p>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">{t('landing.footerPlatform')}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/65">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <Link to={link.href} className="transition hover:text-lime-300">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">{t('landing.footerFarmers')}</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-white/65">
                <li>
                  <Link to="/login" className="transition hover:text-lime-300">
                    {t('landing.footerLogin')}
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="transition hover:text-lime-300">
                    {t('landing.footerCreate')}
                  </Link>
                </li>
                <li>
                  <Link to="/admin/login" className="transition hover:text-lime-300">
                    {t('landing.footerAdmin')}
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold text-white">{t('landing.footerPilot')}</h3>
              <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-white/65">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" aria-hidden="true" />
                {t('landing.footerPilotText')}
              </p>
              <p className="mt-3 rounded-xl border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-xs leading-relaxed text-amber-100/85">
                {t('landing.footerSample')}
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs leading-relaxed text-white/45 lg:flex-row lg:items-center lg:justify-between">
            <p>{t('landing.footerRights')}</p>
            <p className="max-w-2xl lg:text-right">{t('landing.footerCredits')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
