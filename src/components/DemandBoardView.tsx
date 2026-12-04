import { useMemo, useState } from 'react';
import { AlertCircle, Calendar, MapPin, Search, Send } from 'lucide-react';
import type {
  DemandRequest,
  DemandUrgency,
  EquipmentCategory,
} from '../types/market.ts';
import { CATEGORY_LABELS_MN, REGIONS_MN } from '../types/market.ts';
import { formatUsd } from '../utils/formatters.ts';

interface DemandBoardViewProps {
  demands: DemandRequest[];
  onSubmitProposal: (demand: DemandRequest) => void;
  onOpenCreateDemand: () => void;
}

export function DemandBoardView({
  demands,
  onSubmitProposal,
  onOpenCreateDemand,
}: DemandBoardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [urgencyFilter, setUrgencyFilter] = useState<DemandUrgency | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<EquipmentCategory | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');

  const filteredDemands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return demands.filter((d) => {
      if (urgencyFilter !== 'all' && d.urgency !== urgencyFilter) return false;
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (regionFilter !== 'all' && d.region !== regionFilter) return false;
      if (q) {
        const hay = `${d.title} ${d.requesterCompany} ${d.mineType} ${d.region} ${d.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [demands, urgencyFilter, categoryFilter, regionFilter, searchQuery]);

  const totalUnitsRequested = useMemo(
    () => filteredDemands.reduce((sum, d) => sum + d.quantityNeeded, 0),
    [filteredDemands]
  );

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Уурхай, захиалагч компани, техникийн нэрээр хайх..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-amber-600 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md">
            {(['all', 'urgent', 'planned'] as const).map((urg) => (
              <button
                key={urg}
                type="button"
                onClick={() => setUrgencyFilter(urg)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  urgencyFilter === urg
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {urg === 'all' ? 'Бүх зар' : urg === 'urgent' ? 'Яаралтай' : 'Төлөвлөгөөт'}
              </button>
            ))}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as EquipmentCategory | 'all')}
            aria-label="Ангилал шүүх"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-amber-600"
          >
            <option value="all">Бүх ангилал</option>
            {(Object.keys(CATEGORY_LABELS_MN) as EquipmentCategory[]).map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS_MN[cat]}
              </option>
            ))}
          </select>

          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label="Бүс нутаг шүүх"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:border-amber-600"
          >
            <option value="all">Бүх аймаг</option>
            {REGIONS_MN.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Summary Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
        <span>
          Идэвхтэй <strong className="font-mono tabular-nums text-slate-900">{filteredDemands.length}</strong>{' '}
          тендер ба захиалга · Нийт шаардлагатай:{' '}
          <strong className="font-mono tabular-nums text-slate-900">{totalUnitsRequested} нэгж</strong>
        </span>
        <button
          type="button"
          onClick={onOpenCreateDemand}
          className="text-xs font-semibold text-amber-800 hover:text-amber-900 cursor-pointer"
        >
          + Шинэ эрэлтийн зар нэмэх
        </button>
      </div>

      {/* Demand List */}
      {filteredDemands.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
          <h3 className="text-base font-semibold text-slate-900">Тохирох эрэлтийн зар олдсонгүй</h3>
          <p className="mt-1 text-sm text-slate-600">
            Шүүлтүүрээ өөрчлөх эсвэл уурхайн техникийн шинэ эрэлт үүсгэнэ үү.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setUrgencyFilter('all');
              setCategoryFilter('all');
              setRegionFilter('all');
            }}
            className="mt-4 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            Бүх зарыг харуулах
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {filteredDemands.map((demand) => (
            <div
              key={demand.id}
              className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 hover:bg-slate-50/70 transition-colors"
            >
              <div className="space-y-2.5 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  {demand.urgency === 'urgent' ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Яаралтай захиалга</span>
                    </span>
                  ) : (
                    <span className="font-medium text-slate-700">Төлөвлөгөөт худалдан авалт</span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{CATEGORY_LABELS_MN[demand.category]}</span>
                  <span aria-hidden="true">·</span>
                  <span>{demand.transactionType === 'lease' ? 'Урт хугацааны түрээс' : 'Худалдан авах'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{demand.createdAt}</span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{demand.title}</h3>

                <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">{demand.notes}</p>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{demand.region} ({demand.mineType})</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>Хүргэх хугацаа: {demand.targetDeliveryDate}</span>
                  </span>
                  <span>
                    Захиалагч: <strong className="text-slate-800">{demand.requesterCompany}</strong>
                  </span>
                  <span>
                    Сонирхож буй брэнд: <strong className="text-slate-800">{demand.preferredBrands.join(', ')}</strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-4 lg:min-w-[220px] shrink-0 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                <div className="lg:text-right">
                  <p className="text-xs text-slate-500">
                    Төсвийн дээд хязгаар ({demand.transactionType === 'lease' ? 'сар/нэгж' : 'нийт'})
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-slate-900 font-mono tabular-nums">
                    {formatUsd(demand.budgetMaxUsd)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 font-mono tabular-nums">
                    Тоо ширхэг: {demand.quantityNeeded} ш · Ирсэн санал: {demand.proposalsCount}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onSubmitProposal(demand)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Санал илгээх</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
