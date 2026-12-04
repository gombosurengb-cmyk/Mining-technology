import { useMemo, useState } from 'react';
import { ArrowUpRight, AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import type {
  DemandRequest,
  EquipmentCategory,
  EquipmentListing,
  MarketOverviewPayload,
  MongoliaLiveFeed,
} from '../types/market.ts';
import { CATEGORY_LABELS_MN } from '../types/market.ts';
import { formatMongoliaDate, formatMongoliaDateTime, formatUsd } from '../utils/formatters.ts';
import { SupplyDemandChart } from './Charts.tsx';
import { MongoliaLivePanel } from './MongoliaLivePanel.tsx';

interface MarketOverviewViewProps {
  overview: MarketOverviewPayload;
  mongoliaFeed: MongoliaLiveFeed;
  feedSyncing: boolean;
  onSyncFeed: () => void;
  listings: EquipmentListing[];
  demands: DemandRequest[];
  onNavigateToSupply: (category?: EquipmentCategory) => void;
  onNavigateToDemand: () => void;
}

export function MarketOverviewView({
  overview,
  mongoliaFeed,
  feedSyncing,
  onSyncFeed,
  listings,
  demands,
  onNavigateToSupply,
  onNavigateToDemand,
}: MarketOverviewViewProps) {
  const [periodFilter, setPeriodFilter] = useState<'all' | '2025' | '2026'>('all');
  const [chartMetric, setChartMetric] = useState<'units' | 'value'>('units');

  const filteredTrends = useMemo(() => {
    if (periodFilter === 'all') return overview.quarterlyTrends;
    return overview.quarterlyTrends.filter((item) => item.quarter.startsWith(periodFilter));
  }, [overview.quarterlyTrends, periodFilter]);

  const kpis = useMemo(() => {
    const totalMarketMUsd = filteredTrends.reduce((sum, q) => sum + q.marketValueMUsd, 0);
    const totalDemand = overview.categoryMetrics.reduce((sum, c) => sum + c.demandUnits, 0);
    const totalSupply = overview.categoryMetrics.reduce((sum, c) => sum + c.supplyUnits, 0);
    const gapUnits = totalDemand - totalSupply;
    const gapPct = totalDemand > 0 ? ((gapUnits / totalDemand) * 100).toFixed(1) : '0.0';
    const avgLeadTime = Math.round(
      overview.categoryMetrics.reduce((sum, c) => sum + c.avgLeadTimeDays, 0) /
        Math.max(1, overview.categoryMetrics.length)
    );

    return {
      totalMarketMUsd,
      totalDemand,
      totalSupply,
      gapUnits,
      gapPct,
      avgLeadTime,
    };
  }, [filteredTrends, overview.categoryMetrics]);

  return (
    <div className="space-y-8">
      {/* Update Date Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          Мэдээлэл шинэчилсэн өдөр:{' '}
          <strong className="font-mono tabular-nums text-slate-900">
            {formatMongoliaDate(mongoliaFeed.lastSyncedAt)} ({formatMongoliaDateTime(mongoliaFeed.lastSyncedAt)})
          </strong>
        </span>
        <span className="text-slate-500">Автомат шинэчлэлт: 15 минут тутамд</span>
      </div>

      {/* KPI Summary Strip */}
      <section aria-label="Зах зээлийн үндсэн үзүүлэлтүүд">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">Зах зээлийн эргэлт ({periodFilter === 'all' ? '2025–2026' : periodFilter})</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              ${kpis.totalMarketMUsd.toFixed(1)} сая
            </p>
            <p className="mt-1.5 text-xs text-slate-600 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Жилийн өсөлт +16.8% · Импорт голлосон</span>
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">Нийт эрэлт ба нийлүүлэлтийн зөрүү</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              -{kpis.gapUnits} нэгж ({kpis.gapPct}%)
            </p>
            <p className="mt-1.5 text-xs text-amber-800 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Эрэлт {kpis.totalDemand} · Нийлүүлэлт {kpis.totalSupply}</span>
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">Бирж дээрх бэлэн нийлүүлэлт</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {listings.reduce((sum, l) => sum + l.quantityAvailable, 0)} техник
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              {listings.length} баталгаажсан зар · {demands.length} идэвхтэй тендер
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">Импортын дундаж хүргэлт</p>
            <p className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {kpis.avgLeadTime} хоног
            </p>
            <p className="mt-1.5 text-xs text-slate-600">
              Гаалийн бүрдүүлэлт, тээвэр орсон хугацаа
            </p>
          </div>
        </div>
      </section>

      {/* Live Continuous Mongolia Macro, FX, and Mine Weather Feed */}
      <MongoliaLivePanel feed={mongoliaFeed} syncing={feedSyncing} onSyncNow={onSyncFeed} />

      {/* Main Chart + Actionable Insights */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900 [text-wrap:balance]">
              Улирлын эрэлт ба нийлүүлэлтийн тэнцвэр
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Уурхайн захиалгын бодит эрэлт ба дотоод дилер, импортын нийлүүлэлтийн динамик
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-md">
              {(['all', '2025', '2026'] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setPeriodFilter(period)}
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    periodFilter === period
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {period === 'all' ? 'Бүх улирал' : `${period} он`}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setChartMetric('units')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMetric === 'units'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Тоо ширхэг
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('value')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMetric === 'value'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Зах зээлийн дүн ($)
              </button>
            </div>
          </div>
        </div>

        <div className="pt-5">
          <div className="mb-4 flex items-center gap-6 text-xs text-slate-600">
            {chartMetric === 'units' ? (
              <>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-slate-900 inline-block" />
                  <span>Зах зээлийн эрэлт (нэгж)</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-xs bg-amber-600 inline-block" />
                  <span>Бодит нийлүүлэлт (нэгж)</span>
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-2">
                <span className="w-3 h-3 rounded-xs bg-amber-700 inline-block" />
                <span>Улирлын нийт гүйлгээний дүн ($ сая)</span>
              </span>
            )}
          </div>

          <SupplyDemandChart data={filteredTrends} metricMode={chartMetric} />
        </div>
      </section>

      {/* High-Density Category Supply-Demand Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Тоног төхөөрөмжийн ангилал бүрийн эрэлт-нийлүүлэлтийн матриц
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Ангилал дээр дарж бирж дээрх бэлэн техникийн жагсаалтыг шүүж харна уу
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToDemand}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Идэвхтэй тендерүүд харах</span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-6">Тоног төхөөрөмжийн ангилал</th>
                <th className="py-3 px-4 text-right">Эрэлт (нэгж)</th>
                <th className="py-3 px-4 text-right">Нийлүүлэлт</th>
                <th className="py-3 px-4 text-right">Зөрүү</th>
                <th className="py-3 px-4 text-right">Дундаж үнэ (USD)</th>
                <th className="py-3 px-4 text-right">Нийлүүлэлт (хоног)</th>
                <th className="py-3 px-6 text-right">Зах зээлийн төлөв</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {overview.categoryMetrics.map((row) => {
                const gap = row.supplyUnits - row.demandUnits;
                const gapPct = Math.round((gap / Math.max(1, row.demandUnits)) * 100);
                const isDeficit = gapPct <= -15;
                const isSurplus = gap > 0;

                return (
                  <tr
                    key={row.category}
                    onClick={() => onNavigateToSupply(row.category)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      <div className="flex items-center justify-between gap-2">
                        <span>{row.labelMn}</span>
                        <span className="text-xs text-slate-400 font-normal hidden sm:inline">
                          {CATEGORY_LABELS_MN[row.category]}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {row.demandUnits}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                      {row.supplyUnits}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums font-medium ${
                        gap < 0 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {gap > 0 ? `+${gap}` : gap} ({gapPct > 0 ? `+${gapPct}%` : `${gapPct}%`})
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatUsd(row.avgPriceUsd)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {row.avgLeadTimeDays} хоног
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      {isDeficit ? (
                        <span className="inline-flex items-center justify-end gap-1.5 text-xs font-medium text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Хомсдолтой</span>
                        </span>
                      ) : isSurplus ? (
                        <span className="inline-flex items-center justify-end gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Нийлүүлэлт хангалттай</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-end gap-1.5 text-xs font-medium text-amber-700">
                          <span>Тэнцвэр дунд</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Regional Mining Demand Grid */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="pb-5 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">
            Бүс нутгийн уурхайн эрэлт ба техникийн хангамж
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Аймаг, бүс нутаг тус бүрийн идэвхтэй уурхайн захиалга ба орон нутгийн бэлэн паркийн харьцаа
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-6 pt-5">
          {overview.regionalMetrics.map((reg) => {
            const coveragePct = Math.min(
              100,
              Math.round((reg.localSupplyUnits / Math.max(1, reg.activeDemandUnits)) * 100)
            );
            return (
              <div key={reg.region} className="pb-5 border-b border-slate-100 last:border-b-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">{reg.region}</h3>
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    Хангамж: {coveragePct}%
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {reg.primaryMineral} · {reg.keyMines}
                </p>

                <div className="mt-3 h-2 w-full bg-slate-100 rounded-xs overflow-hidden">
                  <div
                    className={`h-full ${coveragePct < 70 ? 'bg-amber-600' : 'bg-slate-800'}`}
                    style={{ width: `${coveragePct}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs font-mono tabular-nums text-slate-600">
                  <span>Эрэлт: {reg.activeDemandUnits} нэгж</span>
                  <span>Бэлэн: {reg.localSupplyUnits} нэгж</span>
                  <span>Тээвэр: {reg.avgTransportDays} хоног</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
