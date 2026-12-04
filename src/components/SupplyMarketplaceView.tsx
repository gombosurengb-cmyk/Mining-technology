import { useMemo, useState } from 'react';
import { Download, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type {
  EquipmentCategory,
  EquipmentCondition,
  EquipmentListing,
  TransactionType,
} from '../types/market.ts';
import {
  CATEGORY_LABELS_MN,
  CONDITION_LABELS_MN,
  REGIONS_MN,
  TRANSACTION_LABELS_MN,
} from '../types/market.ts';
import { downloadCsv, formatMntFromUsd, formatNumber, formatUsd } from '../utils/formatters.ts';
import { EquipmentImage } from './EquipmentImage.tsx';

interface SupplyMarketplaceViewProps {
  listings: EquipmentListing[];
  usdRateMnt: number;
  initialCategory: EquipmentCategory | 'all';
  onCategorySync: (category: EquipmentCategory | 'all') => void;
  onSelectListing: (listing: EquipmentListing) => void;
  onOpenCreateListing: () => void;
}

export function SupplyMarketplaceView({
  listings,
  usdRateMnt,
  initialCategory,
  onCategorySync,
  onSelectListing,
  onOpenCreateListing,
}: SupplyMarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [txFilter, setTxFilter] = useState<TransactionType | 'all'>('all');
  const [conditionFilter, setConditionFilter] = useState<EquipmentCondition | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'lead_asc'>('newest');

  const filteredListings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const result = listings.filter((item) => {
      if (initialCategory !== 'all' && item.category !== initialCategory) return false;
      if (txFilter !== 'all' && item.transactionType !== txFilter) return false;
      if (conditionFilter !== 'all' && item.condition !== conditionFilter) return false;
      if (regionFilter !== 'all' && item.region !== regionFilter) return false;

      if (query) {
        const hay = `${item.title} ${item.brand} ${item.model} ${item.supplierName} ${item.region}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return [...result].sort((a, b) => {
      if (sortBy === 'price_asc') return a.priceUsd - b.priceUsd;
      if (sortBy === 'price_desc') return b.priceUsd - a.priceUsd;
      if (sortBy === 'lead_asc') return a.leadTimeDays - b.leadTimeDays;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [listings, initialCategory, txFilter, conditionFilter, regionFilter, searchQuery, sortBy]);

  const resetFilters = () => {
    setSearchQuery('');
    onCategorySync('all');
    setTxFilter('all');
    setConditionFilter('all');
    setRegionFilter('all');
  };

  const handleExportCsv = () => {
    const rows: Array<Array<string | number>> = [
      ['ID', 'Нэр', 'Брэнд', 'Ангилал', 'Нөхцөл', 'Төлөв', 'Үнэ (USD)', 'Байршил', 'Хүргэлт (хоног)', 'Нийлүүлэгч'],
      ...filteredListings.map((item) => [
        item.id,
        item.title,
        item.brand,
        CATEGORY_LABELS_MN[item.category],
        TRANSACTION_LABELS_MN[item.transactionType],
        CONDITION_LABELS_MN[item.condition],
        item.priceUsd,
        item.region,
        item.leadTimeDays,
        item.supplierName,
      ]),
    ];
    downloadCsv('mining-supply-listings.csv', rows);
  };

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Загвар, брэнд, нийлүүлэгчээр хайх (жишээ: CAT 777, Komatsu)..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-amber-600 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              aria-label="Бүс нутаг шүүх"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-amber-600"
            >
              <option value="all">Бүх бүс нутаг</option>
              {REGIONS_MN.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value as EquipmentCondition | 'all')}
              aria-label="Техникийн байдал шүүх"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-amber-600"
            >
              <option value="all">Бүх нөхцөл</option>
              <option value="new">Шинэ</option>
              <option value="refurbished">Сэргээн засварласан</option>
              <option value="used">Ашигласан</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Эрэмбэлэх"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-amber-600"
            >
              <option value="newest">Шинэ зар эхэндээ</option>
              <option value="price_asc">Үнэ: Багаас их рүү</option>
              <option value="price_desc">Үнэ: Ихээс бага руу</option>
              <option value="lead_asc">Хүргэлт: Хамгийн хурдан</option>
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV татах</span>
            </button>
          </div>
        </div>

        {/* Category Segmented Tabs + Transaction Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onCategorySync('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                initialCategory === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Бүх ангилал
            </button>
            {(Object.keys(CATEGORY_LABELS_MN) as EquipmentCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => onCategorySync(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  initialCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {CATEGORY_LABELS_MN[cat]}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md self-start md:self-auto">
            {(['all', 'sale', 'lease', 'order'] as const).map((tx) => (
              <button
                key={tx}
                type="button"
                onClick={() => setTxFilter(tx)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  txFilter === tx
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tx === 'all' ? 'Бүх төрөл' : TRANSACTION_LABELS_MN[tx]}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Results Header */}
      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>
          Нийт <strong className="font-mono tabular-nums text-slate-900">{filteredListings.length}</strong>{' '}
          нийлүүлэлтийн санал олдлоо
        </span>
        {(initialCategory !== 'all' || txFilter !== 'all' || conditionFilter !== 'all' || regionFilter !== 'all' || searchQuery) && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-amber-800 hover:text-amber-900 cursor-pointer"
          >
            Шүүлтүүр цэвэрлэх
          </button>
        )}
      </div>

      {/* Equipment Grid or Empty State */}
      {filteredListings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <SlidersHorizontal className="w-8 h-8 text-slate-400 mx-auto" />
          <h3 className="mt-3 text-base font-semibold text-slate-900">
            Таны шүүлтүүрт тохирох тоног төхөөрөмж олдсонгүй
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Хайлтын нөхцөлөө өөрчлөх эсвэл шинэ нийлүүлэлтийн санал бүртгэнэ үү.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              Шүүлтүүр цэвэрлэх
            </button>
            <button
              type="button"
              onClick={onOpenCreateListing}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer"
            >
              + Нийлүүлэлт бүртгэх
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredListings.map((item) => {
            const benchmarkDiffPct = (
              ((item.priceUsd - item.marketBenchmarkUsd) / item.marketBenchmarkUsd) *
              100
            ).toFixed(1);
            const isBelowBenchmark = item.priceUsd <= item.marketBenchmarkUsd;

            return (
              <article
                key={item.id}
                onClick={() => onSelectListing(item)}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col hover:border-slate-400 transition-colors cursor-pointer group"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden border-b border-slate-200">
                  <EquipmentImage
                    src={item.imageUrl}
                    alt={item.title}
                    category={item.category}
                    className="group-hover:scale-[1.02] transition-transform duration-200"
                  />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                      <span>{item.brand}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.year} он</span>
                      <span aria-hidden="true">·</span>
                      <span>{CONDITION_LABELS_MN[item.condition]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.region}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.createdAt}</span>
                    </div>

                    <h3 className="mt-1.5 text-base font-semibold text-slate-900 leading-snug group-hover:text-amber-800 transition-colors">
                      {item.title}
                    </h3>

                    <div className="mt-3 grid grid-cols-2 gap-y-1.5 text-xs text-slate-600">
                      <span>Ажлын жин: <strong className="font-mono tabular-nums text-slate-800">{item.specs.operatingWeightTons} тн</strong></span>
                      <span>Чадал: <strong className="font-mono tabular-nums text-slate-800">{item.specs.enginePowerKw} кВт</strong></span>
                      <span>Мото-цаг: <strong className="font-mono tabular-nums text-slate-800">{formatNumber(item.hoursUsed)} ц</strong></span>
                      <span>Хүргэлт: <strong className="font-mono tabular-nums text-slate-800">{item.leadTimeDays} хоног</strong></span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold text-slate-900 font-mono tabular-nums">
                        {formatUsd(item.priceUsd)}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {formatMntFromUsd(item.priceUsd, usdRateMnt)}
                      </p>
                      <p className={`text-xs font-mono tabular-nums mt-0.5 ${isBelowBenchmark ? 'text-emerald-700' : 'text-slate-500'}`}>
                        Зах зээлийн дунджаас {benchmarkDiffPct}%
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
                        {item.supplierVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />}
                        <span className="truncate max-w-[130px]">{item.supplierName}</span>
                      </span>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {TRANSACTION_LABELS_MN[item.transactionType]} · {item.quantityAvailable} ш бэлэн
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
