import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  ExternalLink,
  FlaskConical,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  SearchX,
  UserPlus,
  UserRound,
} from 'lucide-react';
import clsx from 'clsx';
import { useData } from '../../context/DataContext';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClasses } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { Select } from '../../components/ui/Field';
import {
  RequirementStatusBadge,
  SampleBadge,
  VerificationBadge,
} from '../../components/ui/StatusBadges';
import { BUYER_CATEGORIES, BUYER_CATEGORY_KEYS } from '../../data/constants';
import type { BuyerCategory, Language } from '../../types';
import {
  formatDate,
  formatINR,
  initials,
  osmLink,
  perUnitKey,
  telHref,
  toQuintals,
  waHref,
} from '../../utils/format';

type QuantityFilter = 'all' | 'under100' | '100to500' | 'over500';
type PriceFilter = 'all' | 'under2000' | '2000to3000' | '3000to5000' | 'above5000';
type SortKey = 'newest' | 'name' | 'priceHigh' | 'quantity';

const AVAILABLE_CROPS = [
  'Tomato', 'Onion', 'Potato', 'Greens', 'Ragi', 'Rice', 'Maize', 'Red Gram', 'Coconut', 'Sugarcane', 'Banana', 'Mango',
];

export default function BuyerDirectory() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { buyers } = useData();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [cropFilter, setCropFilter] = useState(searchParams.get('crop') ?? '');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<'all' | BuyerCategory>('all');
  const [quantity, setQuantity] = useState<QuantityFilter>('all');
  const [price, setPrice] = useState<PriceFilter>('all');
  const [activeOnly, setActiveOnly] = useState(true);
  const [sort, setSort] = useState<SortKey>('newest');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const cropTerm = cropFilter.trim().toLowerCase();
    const locationTerm = location.trim().toLowerCase();

    const list = buyers.filter((buyer) => {
      if (activeOnly && buyer.requirementStatus !== 'active') return false;
      if (
        term &&
        ![
          buyer.businessName,
          buyer.contactPerson,
          buyer.village,
          buyer.district,
          buyer.preferredLocation,
          ...buyer.requiredCrops,
        ]
          .join(' ')
          .toLowerCase()
          .includes(term)
      ) {
        return false;
      }
      if (
        cropTerm &&
        !buyer.requiredCrops.some((crop) => crop.toLowerCase().includes(cropTerm))
      ) {
        return false;
      }
      if (
        locationTerm &&
        ![buyer.village, buyer.district, buyer.preferredLocation, buyer.address]
          .join(' ')
          .toLowerCase()
          .includes(locationTerm)
      ) {
        return false;
      }
      if (category !== 'all' && buyer.businessCategory !== category) return false;
      const quintals = toQuintals(buyer.quantityRequired, buyer.quantityUnit);
      if (quantity === 'under100' && quintals > 100) return false;
      if (quantity === '100to500' && (quintals < 100 || quintals > 500)) return false;
      if (quantity === 'over500' && quintals <= 500) return false;
      if (price !== 'all' && (buyer.expectedPrice ?? 0) <= 0) return false;
      if (price === 'under2000' && (buyer.expectedPrice ?? 0) > 2000) return false;
      if (price === '2000to3000' && ((buyer.expectedPrice ?? 0) <= 2000 || (buyer.expectedPrice ?? 0) > 3000)) return false;
      if (price === '3000to5000' && ((buyer.expectedPrice ?? 0) <= 3000 || (buyer.expectedPrice ?? 0) > 5000)) return false;
      if (price === 'above5000' && (buyer.expectedPrice ?? 0) <= 5000) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sort === 'name') return a.businessName.localeCompare(b.businessName);
      if (sort === 'priceHigh') return (b.expectedPrice ?? 0) - (a.expectedPrice ?? 0);
      if (sort === 'quantity') {
        return (
          toQuintals(b.quantityRequired, b.quantityUnit) -
          toQuintals(a.quantityRequired, a.quantityUnit)
        );
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [activeOnly, buyers, category, cropFilter, location, price, quantity, search, sort]);

  const hasFilters =
    search.trim() !== '' ||
    cropFilter.trim() !== '' ||
    location.trim() !== '' ||
    category !== 'all' ||
    quantity !== 'all' ||
    price !== 'all' ||
    !activeOnly ||
    sort !== 'newest';

  const clearFilters = () => {
    setSearch('');
    setCropFilter('');
    setLocation('');
    setCategory('all');
    setQuantity('all');
    setPrice('all');
    setActiveOnly(true);
    setSort('newest');
  };

  return (
    <div>
      <PageHeader
        title={t('buyers.title')}
        description={t('buyers.subtitle')}
        actions={
          <Link to="/app/suggest-buyer" className={buttonClasses({ variant: 'primary', size: 'md' })}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {t('buyers.suggestBtn')}
          </Link>
        }
      />

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm leading-relaxed text-amber-900">
        <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p>{t('buyers.demoBanner')}</p>
      </div>

      <section className="card mt-5 p-4 sm:p-5" aria-label={t('buyers.filterTitle')}>
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('buyers.searchPh')}
              aria-label={t('buyers.searchPh')}
              className="field-input pl-10"
            />
          </div>
          <div className="w-full md:w-60">
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              aria-label={t('buyers.sortLabel')}
            >
              <option value="newest">{t('buyers.sortNewest')}</option>
              <option value="name">{t('buyers.sortName')}</option>
              <option value="priceHigh">{t('buyers.sortPriceHigh')}</option>
              <option value="quantity">{t('buyers.sortQuantity')}</option>
            </Select>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <div className="relative min-w-0">
            <input
              type="text"
              list="directory-crop-options"
              value={cropFilter}
              onChange={(event) => setCropFilter(event.target.value)}
              placeholder={t('buyers.cropFilterPh')}
              aria-label={t('buyers.cropFilterPh')}
              className="field-input"
            />
            <datalist id="directory-crop-options">
              {AVAILABLE_CROPS.map((crop) => (
                <option key={crop} value={crop} />
              ))}
            </datalist>
          </div>
          <input
            type="text"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder={t('buyers.locationPh')}
            aria-label={t('buyers.locationPh')}
            className="field-input min-w-0"
          />
          <Select
            value={category}
            onChange={(event) => setCategory(event.target.value as 'all' | BuyerCategory)}
            aria-label={t('common.businessCategory')}
          >
            <option value="all">{t('buyers.categoryAll')}</option>
            {BUYER_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {t(BUYER_CATEGORY_KEYS[item])}
              </option>
            ))}
          </Select>
          <Select
            value={quantity}
            onChange={(event) => setQuantity(event.target.value as QuantityFilter)}
            aria-label={t('common.quantity')}
          >
            <option value="all">{t('buyers.qtyAll')}</option>
            <option value="under100">{t('buyers.qtyUnder100')}</option>
            <option value="100to500">{t('buyers.qty100to500')}</option>
            <option value="over500">{t('buyers.qtyOver500')}</option>
          </Select>
          <Select
            value={price}
            onChange={(event) => setPrice(event.target.value as PriceFilter)}
            aria-label={t('common.expectedPrice')}
          >
            <option value="all">{t('buyers.priceAll')}</option>
            <option value="under2000">{t('buyers.priceUnder2000')}</option>
            <option value="2000to3000">{t('buyers.price2000to3000')}</option>
            <option value="3000to5000">{t('buyers.price3000to5000')}</option>
            <option value="above5000">{t('buyers.priceAbove5000')}</option>
          </Select>
        </div>

        <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(event) => setActiveOnly(event.target.checked)}
              className="peer sr-only"
            />
            <span
              className="relative h-5 w-9 shrink-0 rounded-full bg-slate-200 transition after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-primary peer-checked:after:translate-x-4 peer-focus-visible:ring-4 peer-focus-visible:ring-primary/20"
              aria-hidden="true"
            />
            {t('buyers.activeOnly')}
          </label>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-semibold text-muted" aria-live="polite">
              {t('buyers.results', { count: filtered.length })}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-bold text-primary transition hover:text-primary-700"
              >
                {t('buyers.clearFilters')}
              </button>
            )}
          </div>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={t('buyers.noResultsTitle')}
          description={t('buyers.noResultsDesc')}
          className="mt-5"
          action={
            <Button variant="secondary" onClick={clearFilters}>
              {t('buyers.clearFilters')}
            </Button>
          }
        />
      ) : (
        <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((buyer) => {
            const categoryLabel = t(BUYER_CATEGORY_KEYS[buyer.businessCategory]);
            const message = t('buyers.whatsappMessage', {
              name: buyer.contactPerson.split(/\s+/)[0] || buyer.contactPerson,
              crops: buyer.requiredCrops.join(', '),
            });
            const priceUnitKey = perUnitKey(buyer.priceUnit);
            return (
              <article
                key={buyer.id}
                className={clsx(
                  'card flex min-w-0 flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:shadow-card',
                  buyer.requirementStatus === 'expired' && 'bg-slate-50/60',
                )}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-sm font-extrabold text-white">
                    {initials(buyer.businessName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-base font-bold leading-snug text-ink">{buyer.businessName}</h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge tone="slate">{categoryLabel}</Badge>
                      {buyer.isSample && <SampleBadge />}
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-1.5">
                    <UserRound className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    {buyer.contactPerson}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                    {buyer.village}, {buyer.district}
                  </p>
                </div>

                <div className="mt-4 rounded-xl bg-surface p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                    {t('buyers.requires')}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {buyer.requiredCrops.length > 0 ? (
                      buyer.requiredCrops.map((crop) => (
                        <span
                          key={crop}
                          className="rounded-lg border border-primary-100 bg-white px-2 py-1 text-xs font-semibold text-primary-700"
                        >
                          {crop}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted">{t('buyers.noCropsListed')}</span>
                    )}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3">
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        {t('common.quantity')}
                      </p>
                      <p className="mt-0.5 text-sm font-bold leading-snug text-ink">
                        {buyer.quantityRequired} {t(`units.${buyer.quantityUnit}`)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                        {t('buyers.expected')}
                      </p>
                      <p className="mt-0.5 text-sm font-bold leading-snug text-primary">
                        {(buyer.expectedPrice ?? 0) > 0 ? (
                          <>
                            {formatINR(buyer.expectedPrice)}{' '}
                            <span className="text-[11px] font-medium text-muted">
                              {t(priceUnitKey)}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-muted">
                            {t('common.notProvided')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">
                  <span className="font-semibold text-ink">{t('buyers.preferredLocation')}:</span>{' '}
                  {buyer.preferredLocation}
                </p>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                  {buyer.requirementDescription}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <VerificationBadge status={buyer.verificationStatus} />
                  <RequirementStatusBadge status={buyer.requirementStatus} />
                </div>
                <p className="mt-2.5 text-xs text-muted">
                  {t('buyers.expires')}:{' '}
                  <span className="font-semibold text-ink">{formatDate(buyer.expiryDate, language)}</span>
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4">
                  <Link
                    to={`/app/buyers/${buyer.id}`}
                    className={buttonClasses({
                      variant: 'primary',
                      size: 'sm',
                      className: 'col-span-2 w-full text-center',
                    })}
                  >
                    {t('buyers.viewDetails')}
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <a
                    href={telHref(buyer.phone)}
                    aria-label={`${t('buyers.call')}: ${buyer.businessName}`}
                    className={buttonClasses({
                      variant: 'secondary',
                      size: 'sm',
                      className: 'w-full text-center',
                    })}
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {t('buyers.call')}
                  </a>
                  <a
                    href={waHref(buyer.whatsapp, message)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t('buyers.whatsapp')}: ${buyer.businessName}`}
                    className={buttonClasses({
                      variant: 'secondary',
                      size: 'sm',
                      className: 'w-full text-center',
                    })}
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {t('buyers.whatsapp')}
                  </a>
                  <a
                    href={osmLink(
                      buyer.latitude,
                      buyer.longitude,
                      `${buyer.address}, ${buyer.village}, ${buyer.district}`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t('buyers.viewLocation')}: ${buyer.businessName}`}
                    className={buttonClasses({
                      variant: 'secondary',
                      size: 'sm',
                      className: 'col-span-2 w-full text-center',
                    })}
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {t('buyers.viewLocation')}
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
