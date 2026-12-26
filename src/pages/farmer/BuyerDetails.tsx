import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  Building2,
  CalendarDays,
  ClipboardList,
  ExternalLink,
  FlaskConical,
  IndianRupee,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  ShieldCheck,
  Store,
  UserRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { Badge } from '../../components/ui/Badge';
import { buttonClasses } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import {
  RequirementStatusBadge,
  SampleBadge,
  VerificationBadge,
} from '../../components/ui/StatusBadges';
import { BUYER_CATEGORY_KEYS } from '../../data/constants';
import type { Language } from '../../types';
import {
  buyerMapQuery,
  formatDate,
  formatINR,
  formatPhoneDisplay,
  initials,
  osmEmbedUrl,
  osmLink,
  perUnitKey,
  telHref,
  waHref,
} from '../../utils/format';

function DetailItem({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-line/80 bg-surface/60 p-3.5">
      <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
        <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {label}
      </dt>
      <dd className="mt-1.5 break-words text-sm font-semibold leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

function CardHeading({
  icon: Icon,
  title,
  tone = 'bg-primary-50 text-primary',
}: {
  icon: LucideIcon;
  title: string;
  tone?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">{title}</h2>
    </div>
  );
}

export default function BuyerDetails() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { buyerId } = useParams<{ buyerId: string }>();
  const { buyers } = useData();
  const buyer = buyers.find((item) => item.id === buyerId);

  if (!buyer) {
    return (
      <div>
        <PageHeader
          title={t('buyers.title')}
          back={{ to: '/app/buyers', label: t('buyers.back') }}
        />
        <EmptyState
          icon={Store}
          title={t('buyers.notFoundTitle')}
          description={t('buyers.notFoundDesc')}
          action={
            <Link to="/app/buyers" className={buttonClasses({ variant: 'primary', size: 'md' })}>
              {t('buyers.back')}
            </Link>
          }
        />
      </div>
    );
  }

  const categoryLabel = t(BUYER_CATEGORY_KEYS[buyer.businessCategory]);
  const message = t('buyers.whatsappMessage', {
    name: buyer.contactPerson.split(/\s+/)[0] || buyer.contactPerson,
    crops: buyer.requiredCrops.join(', '),
  });
  const directionsLink = osmLink(buyer.latitude, buyer.longitude, buyerMapQuery(buyer));

  const related = buyers
    .filter(
      (item) =>
        item.id !== buyer.id &&
        (item.businessCategory === buyer.businessCategory ||
          item.requiredCrops.some((crop) =>
            buyer.requiredCrops.some((wanted) => wanted.toLowerCase() === crop.toLowerCase()),
          )),
    )
    .sort((a, b) => {
      const activeDiff = Number(b.requirementStatus === 'active') - Number(a.requirementStatus === 'active');
      if (activeDiff !== 0) return activeDiff;
      const shared = (item: typeof a) =>
        item.requiredCrops.filter((crop) =>
          buyer.requiredCrops.some((wanted) => wanted.toLowerCase() === crop.toLowerCase()),
        ).length;
      return shared(b) - shared(a);
    })
    .slice(0, 3);

  return (
    <div>
      <PageHeader
        title={buyer.businessName}
        description={`${categoryLabel} · ${buyer.village}, ${buyer.district}`}
        back={{ to: '/app/buyers', label: t('buyers.back') }}
        actions={
          <>
            <a
              href={telHref(buyer.phone)}
              className={buttonClasses({ variant: 'primary', size: 'md' })}
            >
              <Phone className="h-4 w-4" aria-hidden="true" />
              {t('buyers.callNow')}
            </a>
            <a
              href={waHref(buyer.whatsapp, message)}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: 'secondary', size: 'md' })}
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t('buyers.whatsappBtn')}
            </a>
            <a
              href={directionsLink}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: 'secondary', size: 'md' })}
            >
              <Navigation className="h-4 w-4" aria-hidden="true" />
              {t('buyers.getDirections')}
            </a>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="slate">{categoryLabel}</Badge>
        {buyer.isSample && <SampleBadge />}
        <VerificationBadge status={buyer.verificationStatus} />
        <RequirementStatusBadge status={buyer.requirementStatus} />
      </div>

      {buyer.isSample && (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm leading-relaxed text-amber-900">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{t('buyers.sampleNotice')}</p>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <section className="card p-5 sm:p-6">
            <CardHeading icon={ClipboardList} title={t('buyers.requirementDetails')} />
            <div className="mt-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                {t('buyers.requiredCrops')}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {buyer.requiredCrops.length > 0 ? (
                  buyer.requiredCrops.map((crop) => (
                    <span
                      key={crop}
                      className="rounded-lg border border-primary-100 bg-primary-50/60 px-2.5 py-1.5 text-sm font-semibold text-primary-700"
                    >
                      {crop}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-muted">{t('buyers.noCropsListed')}</span>
                )}
              </div>

              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                <DetailItem icon={Package} label={t('buyers.quantityRequired')}>
                  {buyer.quantityRequired} {t(`units.${buyer.quantityUnit}`)}
                </DetailItem>
                <DetailItem icon={IndianRupee} label={t('buyers.expectedPrice')}>
                  {(buyer.expectedPrice ?? 0) > 0 ? (
                    <>
                      {formatINR(buyer.expectedPrice)}{' '}
                      <span className="text-xs font-medium text-muted">
                        {t(perUnitKey(buyer.priceUnit))}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm font-medium text-muted">{t('common.notProvided')}</span>
                  )}
                </DetailItem>
                <DetailItem icon={MapPin} label={t('buyers.preferredLocationLabel')}>
                  {buyer.preferredLocation}
                </DetailItem>
                <DetailItem icon={CalendarDays} label={t('buyers.expiryDate')}>
                  {formatDate(buyer.expiryDate, language)}
                </DetailItem>
                <div className="min-w-0 rounded-xl border border-line/80 bg-surface/60 p-3.5 sm:col-span-2">
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    {t('buyers.requirementStatus')}
                  </dt>
                  <dd className="mt-2">
                    <RequirementStatusBadge status={buyer.requirementStatus} />
                  </dd>
                </div>
              </dl>

              <div className="mt-4 rounded-xl bg-surface p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  {t('buyers.requirementDescription')}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  {buyer.requirementDescription || t('common.notProvided')}
                </p>
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <CardHeading
              icon={UserRound}
              title={t('buyers.contactInfoTitle')}
              tone="bg-sky-50 text-sky-700"
            />
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <DetailItem icon={UserRound} label={t('buyers.contactPerson')}>
                {buyer.contactPerson}
              </DetailItem>
              <DetailItem icon={Phone} label={t('buyers.phone')}>
                <a href={telHref(buyer.phone)} className="text-primary transition hover:underline">
                  {formatPhoneDisplay(buyer.phone)}
                </a>
              </DetailItem>
              <DetailItem icon={MessageCircle} label={t('buyers.whatsappNumber')}>
                <a
                  href={waHref(buyer.whatsapp, message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary transition hover:underline"
                >
                  {formatPhoneDisplay(buyer.whatsapp)}
                </a>
              </DetailItem>
              <DetailItem icon={MapPin} label={t('buyers.address')}>
                {buyer.address}
              </DetailItem>
            </dl>
          </section>

          <section className="card p-5 sm:p-6">
            <CardHeading
              icon={Building2}
              title={t('buyers.aboutTitle')}
              tone="bg-accent-light text-accent-dark"
            />
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <DetailItem icon={Building2} label={t('buyers.businessCategory')}>
                {categoryLabel}
              </DetailItem>
              <DetailItem icon={ShieldCheck} label={t('buyers.verificationStatus')}>
                <VerificationBadge status={buyer.verificationStatus} />
              </DetailItem>
              <div className="min-w-0 rounded-xl bg-surface p-4 sm:col-span-2">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  {t('buyers.businessDescription')}
                </dt>
                <dd className="mt-2 text-sm leading-relaxed text-slate-700">
                  {buyer.description || t('common.notProvided')}
                </dd>
              </div>
            </dl>
          </section>
        </div>

        <aside className="min-w-0 space-y-5 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-3xl bg-primary p-5 text-white shadow-lift sm:p-6">
            <h2 className="text-lg font-bold tracking-tight">{t('buyers.contactCardTitle')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-primary-100/90">
              {t('buyers.contactCardText')}
            </p>
            <div className="mt-5 space-y-2.5">
              <a
                href={telHref(buyer.phone)}
                className={buttonClasses({ variant: 'white', size: 'md', fullWidth: true })}
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                {t('buyers.callNow')}
              </a>
              <a
                href={waHref(buyer.whatsapp, message)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: 'lime', size: 'md', fullWidth: true })}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {t('buyers.whatsappBtn')}
              </a>
              <a
                href={directionsLink}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({
                  variant: 'ghost',
                  size: 'md',
                  fullWidth: true,
                  className: 'border border-white/20 text-white hover:bg-white/10',
                })}
              >
                <Navigation className="h-4 w-4" aria-hidden="true" />
                {t('buyers.getDirections')}
              </a>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="px-5 pb-3 pt-5">
              <h2 className="text-base font-bold tracking-tight text-ink">
                {t('buyers.locationCardTitle')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">{buyer.address}</p>
            </div>
            {buyer.latitude !== undefined && buyer.longitude !== undefined ? (
              <div className="px-4">
                <iframe
                  title={t('buyers.locationCardTitle')}
                  src={osmEmbedUrl(buyer.latitude, buyer.longitude, buyer.village)}
                  className="h-56 w-full rounded-2xl border border-line"
                  loading="lazy"
                />
              </div>
            ) : (
              <div className="mx-4 flex h-36 flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-4 text-center">
                <MapPin className="h-6 w-6 text-primary-300" aria-hidden="true" />
                <p className="mt-2 text-xs leading-relaxed text-muted">{t('buyers.noMap')}</p>
              </div>
            )}
            <div className="p-4">
              <a
                href={directionsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-primary transition hover:text-primary-700"
              >
                {t('buyers.openMap')}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-10">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              {t('buyers.relatedTitle')}
            </h2>
            <p className="mt-1 text-sm text-muted">{t('buyers.relatedSubtitle')}</p>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {related.map((item) => (
              <article key={item.id} className="card flex min-w-0 flex-col p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-xs font-extrabold text-primary">
                    {initials(item.businessName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold leading-snug text-ink">{item.businessName}</h3>
                    <p className="mt-0.5 text-xs text-muted">
                      {t(BUYER_CATEGORY_KEYS[item.businessCategory])} · {item.village}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {item.requiredCrops.slice(0, 3).map((crop) => (
                    <span
                      key={crop}
                      className="rounded-lg border border-primary-100 bg-primary-50/60 px-2 py-1 text-xs font-semibold text-primary-700"
                    >
                      {crop}
                    </span>
                  ))}
                  {item.requiredCrops.length > 3 && (
                    <span className="text-xs font-semibold text-muted">
                      +{item.requiredCrops.length - 3}
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {item.isSample && <SampleBadge />}
                  <RequirementStatusBadge status={item.requirementStatus} />
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
                  <Link
                    to={`/app/buyers/${item.id}`}
                    className={buttonClasses({
                      variant: 'secondary',
                      size: 'sm',
                      className: 'flex-1 text-center',
                    })}
                  >
                    {t('buyers.viewDetails')}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <a
                    href={telHref(item.phone)}
                    aria-label={`${t('buyers.call')}: ${item.businessName}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-primary transition hover:border-primary-200 hover:bg-primary-50"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a
                    href={waHref(
                      item.whatsapp,
                      t('buyers.whatsappMessage', {
                        name: item.contactPerson.split(/\s+/)[0] || item.contactPerson,
                        crops: item.requiredCrops.join(', '),
                      }),
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t('buyers.whatsapp')}: ${item.businessName}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-white text-primary transition hover:border-primary-200 hover:bg-primary-50"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
