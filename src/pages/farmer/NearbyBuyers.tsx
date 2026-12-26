import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  ExternalLink,
  FlaskConical,
  IndianRupee,
  Loader2,
  LocateFixed,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Search,
  SearchX,
} from 'lucide-react';
import clsx from 'clsx';
import { useData } from '../../context/DataContext';
import { Button, buttonClasses } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { Select } from '../../components/ui/Field';
import {
  RequirementStatusBadge,
  SampleBadge,
  VerificationBadge,
} from '../../components/ui/StatusBadges';
import { BUYER_CATEGORY_KEYS } from '../../data/constants';
import type { Buyer } from '../../types';
import {
  buyerMapQuery,
  formatINR,
  haversineKm,
  initials,
  osmEmbedUrl,
  osmLink,
  perUnitKey,
  telHref,
  waHref,
} from '../../utils/format';

type LocationStatus = 'idle' | 'locating' | 'on' | 'error' | 'unsupported';

export default function NearbyBuyers() {
  const { t } = useTranslation();
  const { buyers } = useData();

  const [search, setSearch] = useState('');
  const [village, setVillage] = useState('all');
  const [district, setDistrict] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('idle');

  const villages = useMemo(
    () => Array.from(new Set(buyers.map((buyer) => buyer.village))).sort(),
    [buyers],
  );
  const districts = useMemo(
    () => Array.from(new Set(buyers.map((buyer) => buyer.district))).sort(),
    [buyers],
  );

  const distanceFor = (buyer: Buyer): number | null => {
    if (!userCoords || buyer.latitude === undefined || buyer.longitude === undefined) return null;
    return haversineKm(userCoords.lat, userCoords.lng, buyer.latitude, buyer.longitude);
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = buyers.filter((buyer) => {
      const matchesSearch =
        !term ||
        [
          buyer.businessName,
          buyer.village,
          buyer.district,
          buyer.preferredLocation,
          buyer.address,
          ...buyer.requiredCrops,
        ]
          .join(' ')
          .toLowerCase()
          .includes(term);
      const matchesVillage = village === 'all' || buyer.village === village;
      const matchesDistrict = district === 'all' || buyer.district === district;
      return matchesSearch && matchesVillage && matchesDistrict;
    });

    return [...list].sort((a, b) => {
      if (userCoords) {
        const da = distanceFor(a);
        const db = distanceFor(b);
        if (da !== null && db !== null) return da - db;
        if (da !== null) return -1;
        if (db !== null) return 1;
      }
      const activeDiff =
        Number(b.requirementStatus === 'active') - Number(a.requirementStatus === 'active');
      if (activeDiff !== 0) return activeDiff;
      return b.createdAt.localeCompare(a.createdAt);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buyers, district, search, userCoords, village]);

  const selectedBuyer = filtered.find((buyer) => buyer.id === selectedId) ?? filtered[0] ?? null;
  const selectedHasCoords =
    selectedBuyer?.latitude !== undefined && selectedBuyer?.longitude !== undefined;

  const hasFilters = search.trim() !== '' || village !== 'all' || district !== 'all';

  const clearFilters = () => {
    setSearch('');
    setVillage('all');
    setDistrict('all');
  };

  const requestLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocationStatus('unsupported');
      return;
    }
    setLocationStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserCoords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocationStatus('on');
      },
      () => {
        setUserCoords(null);
        setLocationStatus('error');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const distanceLabel = (km: number) => {
    const rounded = km < 10 ? km.toFixed(1) : String(Math.round(km));
    return t('nearby.distanceAway', { km: rounded });
  };

  const locationMessage =
    locationStatus === 'on'
      ? { text: t('nearby.locationOn'), tone: 'border-primary-200 bg-primary-50 text-primary-800' }
      : locationStatus === 'error'
        ? { text: t('nearby.locationDenied'), tone: 'border-amber-200 bg-amber-50 text-amber-900' }
        : locationStatus === 'unsupported'
          ? { text: t('nearby.locationUnsupported'), tone: 'border-amber-200 bg-amber-50 text-amber-900' }
          : { text: t('nearby.locationOff'), tone: 'border-line bg-white text-slate-600' };

  const mapSrc = selectedBuyer
    ? osmEmbedUrl(selectedBuyer.latitude, selectedBuyer.longitude, selectedBuyer.village)
    : osmEmbedUrl(undefined, undefined, 'Doddaballapura');

  const openMapHref = selectedBuyer
    ? osmLink(selectedBuyer.latitude, selectedBuyer.longitude, buyerMapQuery(selectedBuyer))
    : osmLink(undefined, undefined, 'Bengaluru Rural, Karnataka, India');

  return (
    <div>
      <PageHeader title={t('nearby.title')} description={t('nearby.subtitle')} />

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm leading-relaxed text-amber-900">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t('nearby.demoNote')}</p>
      </div>

      <section className="card mt-5 p-4 sm:p-5" aria-label={t('nearby.filtersLabel')}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(0,0.8fr))_auto]">
          <div className="relative min-w-0 md:col-span-2 xl:col-span-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('nearby.searchPh')}
              aria-label={t('nearby.searchLabel')}
              className="field-input pl-10"
            />
          </div>
          <Select
            value={village}
            onChange={(event) => setVillage(event.target.value)}
            aria-label={t('common.village')}
          >
            <option value="all">{t('nearby.allVillages')}</option>
            {villages.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Select
            value={district}
            onChange={(event) => setDistrict(event.target.value)}
            aria-label={t('common.district')}
          >
            <option value="all">{t('nearby.allDistricts')}</option>
            {districts.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Button
            variant="secondary"
            onClick={requestLocation}
            disabled={locationStatus === 'locating'}
            leftIcon={
              locationStatus === 'locating' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LocateFixed className="h-4 w-4" aria-hidden="true" />
              )
            }
            className="w-full xl:w-auto"
          >
            {locationStatus === 'locating' ? t('nearby.locating') : t('nearby.useLocation')}
          </Button>
        </div>

        <div className="mt-3 flex flex-col gap-2 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className={clsx('rounded-lg px-1 py-0.5 text-xs leading-relaxed', locationMessage.tone, 'border-0 bg-transparent px-0')}>
            {locationMessage.text}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-muted" aria-live="polite">
              {t('nearby.results', { count: filtered.length })}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-bold text-primary transition hover:text-primary-700"
              >
                {t('nearby.clearFilters')}
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px]">
        <aside className="order-first min-w-0 lg:order-last lg:sticky lg:top-24 lg:self-start">
          <section className="card overflow-hidden">
            <div className="px-5 pb-3 pt-5">
              <h2 className="flex items-center gap-2 text-base font-bold tracking-tight text-ink">
                <MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                {t('nearby.mapTitle')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">{t('nearby.mapHint')}</p>
            </div>
            <iframe
              title={t('nearby.mapTitle')}
              src={mapSrc}
              className="h-[300px] w-full border-y border-line sm:h-[380px] lg:h-[400px]"
              loading="lazy"
            />
            <div className="space-y-3 p-4 sm:p-5">
              {selectedBuyer ? (
                <div className="rounded-xl bg-surface p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                    {t('nearby.selectedBuyer')}
                  </p>
                  <p className="mt-1 text-sm font-bold leading-snug text-ink">
                    {selectedBuyer.businessName}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    {selectedBuyer.address}
                  </p>
                  {!selectedHasCoords && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-2 text-xs leading-relaxed text-amber-900">
                      {t('nearby.noCoords')}
                    </p>
                  )}
                </div>
              ) : (
                <p className="rounded-xl bg-surface p-3.5 text-xs leading-relaxed text-muted">
                  {t('nearby.pilotRegion')}
                </p>
              )}
              <a
                href={openMapHref}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses({ variant: 'secondary', size: 'sm', fullWidth: true })}
              >
                {t('nearby.openMap')}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </section>
        </aside>

        <div className="min-w-0">
          {filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={t('nearby.noResultsTitle')}
              description={t('nearby.noResultsDesc')}
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  {t('nearby.clearFilters')}
                </Button>
              }
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((buyer) => {
                const categoryLabel = t(BUYER_CATEGORY_KEYS[buyer.businessCategory]);
                const distance = distanceFor(buyer);
                const isSelected = selectedBuyer?.id === buyer.id;
                const message = t('buyers.whatsappMessage', {
                  name: buyer.contactPerson.split(/\s+/)[0] || buyer.contactPerson,
                  crops: buyer.requiredCrops.join(', '),
                });
                return (
                  <article
                    key={buyer.id}
                    className={clsx(
                      'card min-w-0 p-4 transition sm:p-5',
                      isSelected && 'border-primary/40 ring-2 ring-primary/10',
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-sm font-extrabold text-primary">
                        {initials(buyer.businessName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-base font-bold leading-snug text-ink">
                            {buyer.businessName}
                          </h3>
                          {buyer.isSample && <SampleBadge />}
                        </div>
                        <p className="mt-0.5 text-xs text-muted">
                          {categoryLabel} · {buyer.village}, {buyer.district}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {buyer.requiredCrops.slice(0, 4).map((crop) => (
                            <span
                              key={crop}
                              className="rounded-lg border border-primary-100 bg-primary-50/60 px-2 py-1 text-xs font-semibold text-primary-700"
                            >
                              {crop}
                            </span>
                          ))}
                          {buyer.requiredCrops.length > 4 && (
                            <span className="text-xs font-semibold text-muted">
                              +{buyer.requiredCrops.length - 4}
                            </span>
                          )}
                        </div>
                      </div>
                      {distance !== null && (
                        <span className="shrink-0 rounded-full bg-accent-light px-2.5 py-1 text-[11px] font-bold text-accent-dark">
                          {distanceLabel(distance)}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <Package className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        {buyer.quantityRequired} {t(`units.${buyer.quantityUnit}`)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <IndianRupee className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                        {(buyer.expectedPrice ?? 0) > 0 ? (
                          <>
                            {formatINR(buyer.expectedPrice)}{' '}
                            <span className="text-muted">{t(perUnitKey(buyer.priceUnit))}</span>
                          </>
                        ) : (
                          <span>{t('common.notProvided')}</span>
                        )}
                      </span>
                      <VerificationBadge status={buyer.verificationStatus} />
                      <RequirementStatusBadge status={buyer.requirementStatus} />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                      <Link
                        to={`/app/buyers/${buyer.id}`}
                        className={buttonClasses({ variant: 'primary', size: 'sm' })}
                      >
                        {t('nearby.viewDetails')}
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setSelectedId(buyer.id)}
                        className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                        aria-pressed={isSelected}
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('nearby.showOnMap')}
                      </button>
                      <a
                        href={telHref(buyer.phone)}
                        className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                        aria-label={`${t('nearby.call')}: ${buyer.businessName}`}
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('nearby.call')}
                      </a>
                      <a
                        href={waHref(buyer.whatsapp, message)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClasses({ variant: 'secondary', size: 'sm' })}
                        aria-label={`${t('buyers.whatsapp')}: ${buyer.businessName}`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('buyers.whatsappBtn')}
                      </a>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
