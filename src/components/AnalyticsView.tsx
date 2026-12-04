import { useMemo, useState } from 'react';
import { Calculator, Download } from 'lucide-react';
import type { MarketOverviewPayload } from '../types/market.ts';
import { downloadCsv, formatUsd } from '../utils/formatters.ts';
import { PriceIndexChart } from './Charts.tsx';

interface AnalyticsViewProps {
  overview: MarketOverviewPayload;
}

export function AnalyticsView({ overview }: AnalyticsViewProps) {
  // Interactive TCO & ROI Calculator State
  const [equipmentCost, setEquipmentCost] = useState<number>(920000);
  const [annualHours, setAnnualHours] = useState<number>(4800);
  const [hourlyRevenue, setHourlyRevenue] = useState<number>(195);
  const [hourlyOpCost, setHourlyOpCost] = useState<number>(112);

  const calc = useMemo(() => {
    const netMarginPerHour = hourlyRevenue - hourlyOpCost;
    const annualNetProfit = netMarginPerHour * annualHours;
    const paybackYears = annualNetProfit > 0 ? equipmentCost / annualNetProfit : 0;
    const fiveYearNet = annualNetProfit * 5 - equipmentCost;
    const roiPct = equipmentCost > 0 ? (fiveYearNet / equipmentCost) * 100 : 0;

    return {
      netMarginPerHour,
      annualNetProfit,
      paybackYears,
      fiveYearNet,
      roiPct,
    };
  }, [equipmentCost, annualHours, hourlyRevenue, hourlyOpCost]);

  const handleDownloadResearchCsv = () => {
    const rows: Array<Array<string | number>> = [
      ['Улирал', 'Эрэлт (нэгж)', 'Нийлүүлэлт (нэгж)', 'Зах зээлийн дүн ($ сая)', 'Шинэ техникийн үнийн индекс', 'Ашигласан техникийн үнийн индекс'],
      ...overview.quarterlyTrends.map((q) => [
        q.quarter,
        q.demandUnits,
        q.supplyUnits,
        q.marketValueMUsd,
        q.newPriceIndex,
        q.usedPriceIndex,
      ]),
    ];
    downloadCsv('huderindex-market-research-2025-2026.csv', rows);
  };

  return (
    <div className="space-y-8">
      {/* Price Index Section */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Тоног төхөөрөмжийн үнийн индексийн хөдөлгөөн (2025–2026)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              2024 оны 4-р улирлын үнийг 100.0 суурь болгон тооцсон жишиг үнийн индекс
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadResearchCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Судалгааны дата татах (CSV)</span>
          </button>
        </div>

        <div className="pt-5">
          <div className="mb-4 flex flex-wrap items-center gap-6 text-xs text-slate-600">
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-0.5 bg-slate-900 inline-block" />
              <span>Шинэ техник (CIF Замын-Үүд / Алтанбулаг)</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-4 h-0.5 bg-amber-600 border-b border-dashed inline-block" />
              <span>Ашигласан ба сэргээн засварласан техник</span>
            </span>
          </div>
          <PriceIndexChart data={overview.quarterlyTrends} />
        </div>
      </section>

      {/* Two-Column Split: Import Origin Share & TCO / ROI Calculator */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
        {/* Import Origin Breakdown */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Импортын эх үүсвэр ба брэндийн зах зээлийн эзлэх хувь
            </h2>
            <p className="mt-1 text-sm text-slate-600 pb-4 border-b border-slate-200">
              Монголын уул уурхайн нийт техникийн импортын бүтэц ба хүргэлтийн хугацаа
            </p>

            <div className="divide-y divide-slate-100 mt-2">
              {overview.originShares.map((origin) => (
                <div key={origin.countryMn} className="py-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <div>
                      <span className="text-sm font-semibold text-slate-900">{origin.countryMn}</span>
                      <span className="ml-2 text-xs text-slate-500">{origin.topBrands}</span>
                    </div>
                    <span className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {origin.marketSharePct}%
                    </span>
                  </div>

                  <div className="mt-2 h-2 w-full bg-slate-100 rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-slate-800"
                      style={{ width: `${origin.marketSharePct}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                    <span>Үнийн байршил: {origin.pricePosition}</span>
                    <span className="font-mono tabular-nums">Дундаж нийлүүлэлт: {origin.avgLeadTimeDays} хоног</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive TCO & Payback Calculator */}
        <section className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-4 border-b border-slate-200">
              <Calculator className="w-5 h-5 text-amber-700 shrink-0" />
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Техникийн өгөөж ба эргэн төлөлтийн тооцоолуур (ROI)
                </h2>
                <p className="text-xs text-slate-600">
                  Уурхайн ашиглалтын цаг болон үнийн нөхцөлөөр эргэн төлөгдөх хугацааг тооцоолно уу
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Техникийн үнэ (USD)</span>
                <input
                  type="number"
                  min={50000}
                  step={10000}
                  value={equipmentCost}
                  onChange={(e) => setEquipmentCost(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Жилийн ажиллах цаг (мото-цаг)</span>
                <input
                  type="number"
                  min={500}
                  max={8000}
                  step={100}
                  value={annualHours}
                  onChange={(e) => setAnnualHours(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">1 цагийн орлого / тариф ($/цаг)</span>
                <input
                  type="number"
                  min={20}
                  step={5}
                  value={hourlyRevenue}
                  onChange={(e) => setHourlyRevenue(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Түлш, сэлбэг, цалин ($/цаг)</span>
                <input
                  type="number"
                  min={10}
                  step={5}
                  value={hourlyOpCost}
                  onChange={(e) => setHourlyOpCost(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 w-full px-3 py-2 text-sm font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-amber-600 focus:bg-white"
                />
              </label>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-500">Жилийн цэвэр ашиг</p>
              <p
                className={`mt-1 text-xl font-bold font-mono tabular-nums ${
                  calc.annualNetProfit > 0 ? 'text-slate-900' : 'text-red-700'
                }`}
              >
                {formatUsd(calc.annualNetProfit)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Өртөг нөхөх хугацаа</p>
              <p className="mt-1 text-xl font-bold font-mono tabular-nums text-amber-800">
                {calc.annualNetProfit > 0 ? `${calc.paybackYears.toFixed(1)} жил` : 'Алдагдалтай'}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Цагийн цэвэр ашиг</p>
              <p className="mt-1 text-base font-semibold font-mono tabular-nums text-slate-800">
                {formatUsd(calc.netMarginPerHour)} / цаг
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">5 жилийн өгөөж (ROI)</p>
              <p
                className={`mt-1 text-base font-semibold font-mono tabular-nums ${
                  calc.roiPct >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {calc.roiPct.toFixed(0)}% ({formatUsd(calc.fiveYearNet)})
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
