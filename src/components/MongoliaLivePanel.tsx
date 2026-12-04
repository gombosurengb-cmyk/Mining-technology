import { CalendarDays, CloudSnow, RefreshCw } from 'lucide-react';
import type { MongoliaLiveFeed } from '../types/market.ts';
import { formatMongoliaDate, formatMongoliaDateTime, formatNumber } from '../utils/formatters.ts';

interface MongoliaLivePanelProps {
  feed: MongoliaLiveFeed;
  syncing: boolean;
  onSyncNow: () => void;
}

export function MongoliaLivePanel({ feed, syncing, onSyncNow }: MongoliaLivePanelProps) {
  const formattedDateTime = formatMongoliaDateTime(feed.lastSyncedAt);
  const formattedDateLabel = formatMongoliaDate(feed.lastSyncedAt);

  return (
    <section
      aria-label="Монгол Улсын бодит дата мэдээлэл"
      className="bg-white border border-slate-200 rounded-lg overflow-hidden"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-6 py-4 border-b border-slate-200 bg-slate-50/60">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Монгол Улсын уул уурхай, санхүүгийн бодит дата (Автомат таталт)
          </h2>
          <p className="mt-1 text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1 font-medium text-slate-800">
              <CalendarDays className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>Мэдээлэл шинэчлэлтийн өдөр:</span>
              <strong className="font-mono tabular-nums text-slate-900">
                {formattedDateLabel} ({formattedDateTime})
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>Эх сурвалж: {feed.sources.join(', ')}</span>
            <span aria-hidden="true">·</span>
            <span>{feed.syncStatus === 'live' ? 'Шууд татагдсан' : 'Кэш өгөгдөл'}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onSyncNow}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-md hover:bg-slate-50 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Татаж байна...' : 'Дата шинэчлэх'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Column 1: Mongolbank FX Rates */}
        <div className="p-5">
          <p className="text-xs font-semibold text-slate-500">Монголбанкны албан ханш (MNT)</p>
          <div className="mt-3 space-y-2.5">
            {feed.currencies.map((fx) => (
              <div key={fx.code} className="flex items-baseline justify-between text-sm">
                <span className="text-slate-700">
                  <strong className="font-mono text-slate-900">{fx.code}</strong> · {fx.nameMn}
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  ₮{formatNumber(fx.rateMnt)}
                </span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500 font-mono tabular-nums">
            Ханшийн сар өдөр: {feed.currencies[0]?.rateDate ?? formattedDateTime.slice(0, 10)}
          </p>
        </div>

        {/* Column 2: World Bank Mongolia Macro & Mining Indicators */}
        <div className="p-5">
          <p className="text-xs font-semibold text-slate-500">Макро эдийн засаг ба Уул уурхай (MNG)</p>
          <div className="mt-3 space-y-2.5">
            {feed.macroIndicators.map((ind) => (
              <div key={ind.code} className="flex items-baseline justify-between gap-2 text-xs">
                <span className="text-slate-700 truncate">{ind.labelMn}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                  {ind.value}
                  {ind.unit} <span className="text-slate-400 font-normal">({ind.year})</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Column 3: Open-Meteo Mine Site Weather & Cold-Package Readiness */}
        <div className="p-5">
          <p className="text-xs font-semibold text-slate-500">Ордуудын цаг агаар ба өвлийн бэлэн байдал</p>
          <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
            {feed.mineWeather.map((site) => (
              <div key={site.siteName} className="text-xs">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-medium text-slate-900">{site.siteName}</span>
                  <span
                    className={`font-mono tabular-nums font-semibold ${
                      site.coldPackageAlert ? 'text-amber-800' : 'text-slate-800'
                    }`}
                  >
                    {site.temperatureC > 0 ? `+${site.temperatureC}` : site.temperatureC}°C
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                  {site.coldPackageAlert && <CloudSnow className="w-3 h-3 text-amber-700 shrink-0" />}
                  <span>
                    {site.coldPackageAlert ? 'Хүйтний багц шаардлагатай' : `Салхи: ${site.windSpeedKmh} км/ц`}
                  </span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
