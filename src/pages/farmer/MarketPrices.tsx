import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CalendarDays,
  FlaskConical,
  RotateCcw,
  Search,
  SearchX,
  Sprout,
  Store,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { Select } from '../../components/ui/Field';
import { formatDate, formatINR } from '../../utils/format';
import type { Language } from '../../types';

const AXIS_TICK = { fontSize: 11, fill: '#64748B' };
const TOOLTIP_STYLE = {
  borderRadius: '14px',
  border: '1px solid #E2E8F0',
  boxShadow: '0 12px 30px -18px rgba(23,43,31,0.35)',
  fontSize: '12px',
  fontFamily: '"DM Sans", system-ui, sans-serif',
};

function compactRupee(value: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`;
}

export default function MarketPrices() {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage ?? i18n.language ?? 'en') as Language;
  const { marketPrices, categories } = useData();

  const [search, setSearch] = useState('');
  const [district, setDistrict] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedCrop, setSelectedCrop] = useState('');

  const districts = useMemo(
    () => Array.from(new Set(marketPrices.map((price) => price.district))).sort(),
    [marketPrices],
  );
  const cropCategories = useMemo(
    () => Array.from(new Set(marketPrices.map((price) => price.categoryId))),
    [marketPrices],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return marketPrices.filter((price) => {
      const matchesSearch =
        !term ||
        [price.cropName, price.marketName, price.location, price.district]
          .join(' ')
          .toLowerCase()
          .includes(term);
      const matchesDistrict = district === 'all' || price.district === district;
      const matchesCategory = categoryFilter === 'all' || price.categoryId === categoryFilter;
      return matchesSearch && matchesDistrict && matchesCategory;
    });
  }, [categoryFilter, district, marketPrices, search]);

  const cropNames = useMemo(
    () => Array.from(new Set(filtered.map((price) => price.cropName))),
    [filtered],
  );
  const activeCrop = cropNames.includes(selectedCrop) ? selectedCrop : cropNames[0] ?? '';

  const averageByCrop = useMemo(() => {
    const map = new Map<string, { name: string; total: number; count: number }>();
    filtered.forEach((price) => {
      const entry = map.get(price.cropName) ?? { name: price.cropName, total: 0, count: 0 };
      entry.total += price.modalPrice;
      entry.count += 1;
      map.set(price.cropName, entry);
    });
    return Array.from(map.values()).map((entry) => ({
      name: entry.name,
      modal: Math.round(entry.total / entry.count),
    }));
  }, [filtered]);

  const marketComparison = useMemo(
    () =>
      filtered
        .filter((price) => price.cropName === activeCrop)
        .map((price) => ({
          name: price.marketName.replace(' APMC', ''),
          min: price.minPrice,
          modal: price.modalPrice,
          max: price.maxPrice,
        })),
    [activeCrop, filtered],
  );

  const uniqueCrops = useMemo(
    () => new Set(marketPrices.map((price) => price.cropName)).size,
    [marketPrices],
  );
  const uniqueMarkets = useMemo(
    () => new Set(marketPrices.map((price) => price.marketName)).size,
    [marketPrices],
  );

  const hasFilters = search.trim() !== '' || district !== 'all' || categoryFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setDistrict('all');
    setCategoryFilter('all');
    setSelectedCrop('');
  };

  const categoryName = (id: string) =>
    categories.find((category) => category.id === id)?.name ?? t('crops.categoryFallback');

  const unitLabel = (unit: string) => t(`units.${unit}`, { defaultValue: unit });

  return (
    <div>
      <PageHeader title={t('market.title')} description={t('market.subtitle')} />

      <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50/80 px-4 py-4 sm:px-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-700 shadow-sm">
          <FlaskConical className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-amber-900">{t('market.sampleBannerTitle')}</p>
          <p className="mt-1 text-sm leading-relaxed text-amber-900/85">{t('market.sampleBanner')}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="card flex items-center gap-3.5 p-4">
          <span className="icon-tile bg-primary-50 text-primary">
            <Sprout className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">{t('market.summaryCrops')}</p>
            <p className="mt-0.5 text-2xl font-extrabold text-ink">{uniqueCrops}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4">
          <span className="icon-tile bg-sky-50 text-sky-700">
            <Store className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">{t('market.summaryMarkets')}</p>
            <p className="mt-0.5 text-2xl font-extrabold text-ink">{uniqueMarkets}</p>
          </div>
        </div>
        <div className="card flex items-center gap-3.5 p-4">
          <span className="icon-tile bg-amber-50 text-amber-700">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted">{t('market.summaryUpdated')}</p>
            <p className="mt-0.5 text-base font-extrabold leading-tight text-ink">
              {t('market.summaryUpdatedValue')}
            </p>
          </div>
        </div>
      </div>

      <section className="card mt-5 p-4 sm:p-5" aria-label={t('market.title')}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(2,minmax(0,0.85fr))_auto]">
          <div className="relative min-w-0 md:col-span-2 xl:col-span-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('market.searchPh')}
              aria-label={t('market.searchPh')}
              className="field-input pl-10"
            />
          </div>
          <Select
            value={district}
            onChange={(event) => setDistrict(event.target.value)}
            aria-label={t('common.district')}
          >
            <option value="all">{t('market.allLocations')}</option>
            {districts.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label={t('common.category')}
          >
            <option value="all">{t('market.allCategories')}</option>
            {cropCategories.map((id) => (
              <option key={id} value={id}>
                {categoryName(id)}
              </option>
            ))}
          </Select>
          <Button
            variant="secondary"
            onClick={clearFilters}
            disabled={!hasFilters}
            leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            className="w-full xl:w-auto"
          >
            {t('market.reset')}
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
          <span>{t('common.showing', { shown: filtered.length, total: marketPrices.length })}</span>
          <span className="inline-flex items-center gap-1.5">
            <Badge tone="amber">{t('common.sampleData')}</Badge>
            <span>{t('market.legendHint')}</span>
          </span>
        </div>
      </section>

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={t('market.noResultsTitle')}
          description={t('market.noResultsDesc')}
          className="mt-5"
          action={
            <Button variant="secondary" onClick={clearFilters}>
              {t('market.reset')}
            </Button>
          }
        />
      ) : (
        <>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className="card min-w-0 overflow-hidden p-5 sm:p-6">
              <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
                {t('market.chartByCrop')}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">{t('market.chartByCropDesc')}</p>
              <div
                className="mt-4 h-[320px] w-full"
                role="img"
                aria-label={t('market.priceChartAria')}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={averageByCrop} margin={{ top: 8, right: 8, left: -8, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={{ stroke: '#E2E8F0' }}
                      interval={0}
                      angle={-22}
                      textAnchor="end"
                      height={62}
                    />
                    <YAxis
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      width={54}
                      tickFormatter={(value) => compactRupee(Number(value))}
                    />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(value) => [formatINR(Number(value)), t('market.modalPrice')]}
                      cursor={{ fill: 'rgba(22, 101, 52, 0.06)' }}
                    />
                    <Bar
                      dataKey="modal"
                      name={t('market.modalPrice')}
                      fill="#166534"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={46}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card min-w-0 overflow-hidden p-5 sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
                    {t('market.chartMarketTitle', { crop: activeCrop })}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {t('market.chartMarketDesc')}
                  </p>
                </div>
                <div className="w-full sm:w-44">
                  <Select
                    value={activeCrop}
                    onChange={(event) => setSelectedCrop(event.target.value)}
                    aria-label={t('market.selectCrop')}
                    className="py-2 text-xs"
                  >
                    {cropNames.map((crop) => (
                      <option key={crop} value={crop}>
                        {crop}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div
                className="mt-4 h-[320px] w-full"
                role="img"
                aria-label={t('market.priceChartAria')}
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={marketComparison}
                    margin={{ top: 8, right: 8, left: -8, bottom: 8 }}
                    barGap={4}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                    <XAxis
                      dataKey="name"
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={{ stroke: '#E2E8F0' }}
                      interval={0}
                    />
                    <YAxis
                      tick={AXIS_TICK}
                      tickLine={false}
                      axisLine={false}
                      width={54}
                      tickFormatter={(value) => compactRupee(Number(value))}
                    />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(value, name) => [formatINR(Number(value)), name]}
                      cursor={{ fill: 'rgba(22, 101, 52, 0.06)' }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                    <Bar dataKey="min" name={t('market.minPrice')} fill="#BBF7D0" radius={[5, 5, 0, 0]} maxBarSize={34} />
                    <Bar dataKey="modal" name={t('market.modalPrice')} fill="#166534" radius={[5, 5, 0, 0]} maxBarSize={34} />
                    <Bar dataKey="max" name={t('market.maxPrice')} fill="#84CC16" radius={[5, 5, 0, 0]} maxBarSize={34} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <section className="card mt-5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-3 pt-5">
              <h2 className="text-base font-bold tracking-tight text-ink sm:text-lg">
                {t('market.tableTitle')}
              </h2>
              <Badge tone="amber">{t('common.sampleData')}</Badge>
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto border-t border-line lg:block">
              <table className="w-full min-w-[1050px] border-collapse text-left">
                <thead className="border-b border-line bg-surface/80">
                  <tr>
                    <th className="table-th">{t('market.colCrop')}</th>
                    <th className="table-th">{t('market.colMarket')}</th>
                    <th className="table-th">{t('market.colLocation')}</th>
                    <th className="table-th text-right">{t('market.colMin')}</th>
                    <th className="table-th text-right">{t('market.colMax')}</th>
                    <th className="table-th text-right">{t('market.colModal')}</th>
                    <th className="table-th">{t('market.colUnit')}</th>
                    <th className="table-th">{t('market.colUpdated')}</th>
                    <th className="table-th">{t('market.colSource')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filtered.map((row) => (
                    <tr key={row.id} className="transition hover:bg-surface/50">
                      <td className="table-td">
                        <p className="font-bold text-ink">{row.cropName}</p>
                        <p className="mt-0.5 text-xs text-muted">{categoryName(row.categoryId)}</p>
                      </td>
                      <td className="table-td whitespace-nowrap font-medium">{row.marketName}</td>
                      <td className="table-td whitespace-nowrap text-slate-600">{row.district}</td>
                      <td className="table-td whitespace-nowrap text-right text-slate-600">
                        {formatINR(row.minPrice)}
                      </td>
                      <td className="table-td whitespace-nowrap text-right text-slate-600">
                        {formatINR(row.maxPrice)}
                      </td>
                      <td className="table-td whitespace-nowrap text-right font-bold text-primary">
                        {formatINR(row.modalPrice)}
                      </td>
                      <td className="table-td whitespace-nowrap">{unitLabel(row.unit)}</td>
                      <td className="table-td whitespace-nowrap text-slate-600">
                        {formatDate(row.lastUpdated, language)}
                      </td>
                      <td className="table-td min-w-[170px] text-xs text-muted">
                        {row.source || t('market.sourceValue')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-line border-t border-line lg:hidden">
              {filtered.map((row) => (
                <article key={row.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-ink">{row.cropName}</h3>
                      <p className="mt-0.5 text-xs text-muted">
                        {categoryName(row.categoryId)} · {row.marketName}, {row.district}
                      </p>
                    </div>
                    <Badge tone="amber">{t('common.sample')}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-surface p-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                        {t('market.minPrice')}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-ink">{formatINR(row.minPrice)}</p>
                    </div>
                    <div className="rounded-xl bg-surface p-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                        {t('market.modalPrice')}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-primary">{formatINR(row.modalPrice)}</p>
                    </div>
                    <div className="rounded-xl bg-surface p-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                        {t('market.maxPrice')}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-ink">{formatINR(row.maxPrice)}</p>
                    </div>
                  </div>
                  <dl className="mt-3 space-y-1.5 text-xs text-muted">
                    <div className="flex justify-between gap-3">
                      <dt>{t('market.colUnit')}</dt>
                      <dd className="font-semibold text-ink">{unitLabel(row.unit)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>{t('market.colUpdated')}</dt>
                      <dd className="font-semibold text-ink">{formatDate(row.lastUpdated, language)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt>{t('market.colSource')}</dt>
                      <dd className="text-right font-medium text-slate-600">
                        {row.source || t('market.sourceValue')}
                      </dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
