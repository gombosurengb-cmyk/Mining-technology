import { useState } from 'react';
import type { QuarterlyTrendPoint } from '../types/market.ts';

interface SupplyDemandChartProps {
  data: QuarterlyTrendPoint[];
  metricMode: 'units' | 'value';
}

export function SupplyDemandChart({ data, metricMode }: SupplyDemandChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-slate-500">
        График харуулах өгөгдөл олдсонгүй.
      </div>
    );
  }

  const width = 760;
  const height = 280;
  const padLeft = 52;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 38;
  const innerWidth = width - padLeft - padRight;
  const innerHeight = height - padTop - padBottom;

  const maxVal =
    metricMode === 'units'
      ? Math.max(...data.map((d) => Math.max(d.demandUnits, d.supplyUnits)), 100) * 1.12
      : Math.max(...data.map((d) => d.marketValueMUsd), 50) * 1.15;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: Math.round(maxVal * ratio),
    y: padTop + innerHeight * (1 - ratio),
  }));

  const groupWidth = innerWidth / data.length;
  const barWidth = Math.min(22, groupWidth * 0.28);

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Улирлын эрэлт ба нийлүүлэлтийн харьцуулалт"
      >
        {yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={padLeft}
              y1={tick.y}
              x2={width - padRight}
              y2={tick.y}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            <text
              x={padLeft - 10}
              y={tick.y + 4}
              textAnchor="end"
              className="fill-slate-500 text-[11px] font-mono tabular-nums"
            >
              {metricMode === 'units' ? tick.value : `$${tick.value}M`}
            </text>
          </g>
        ))}

        {data.map((point, index) => {
          const cx = padLeft + index * groupWidth + groupWidth / 2;
          const isHovered = hoveredIdx === index;

          if (metricMode === 'units') {
            const demandH = (point.demandUnits / maxVal) * innerHeight;
            const supplyH = (point.supplyUnits / maxVal) * innerHeight;
            const demandY = padTop + innerHeight - demandH;
            const supplyY = padTop + innerHeight - supplyH;

            return (
              <g
                key={point.quarter}
                onMouseEnter={() => setHoveredIdx(index)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={cx - groupWidth / 2 + 4}
                  y={padTop}
                  width={groupWidth - 8}
                  height={innerHeight}
                  fill={isHovered ? '#F1F5F9' : 'transparent'}
                  rx="4"
                />
                <rect
                  x={cx - barWidth - 3}
                  y={demandY}
                  width={barWidth}
                  height={demandH}
                  rx="2"
                  fill="#0F172A"
                />
                <rect
                  x={cx + 3}
                  y={supplyY}
                  width={barWidth}
                  height={supplyH}
                  rx="2"
                  fill="#D97706"
                />
                <text
                  x={cx}
                  y={height - 12}
                  textAnchor="middle"
                  className={`text-[11px] font-mono tabular-nums ${
                    isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                  }`}
                >
                  {point.quarter}
                </text>
              </g>
            );
          }

          const valH = (point.marketValueMUsd / maxVal) * innerHeight;
          const valY = padTop + innerHeight - valH;

          return (
            <g
              key={point.quarter}
              onMouseEnter={() => setHoveredIdx(index)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={cx - groupWidth / 2 + 4}
                y={padTop}
                width={groupWidth - 8}
                height={innerHeight}
                fill={isHovered ? '#F1F5F9' : 'transparent'}
                rx="4"
              />
              <rect
                x={cx - barWidth}
                y={valY}
                width={barWidth * 2}
                height={valH}
                rx="2"
                fill="#B45309"
              />
              <text
                x={cx}
                y={height - 12}
                textAnchor="middle"
                className={`text-[11px] font-mono tabular-nums ${
                  isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                }`}
              >
                {point.quarter}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-3 text-xs text-slate-700">
          <span className="font-semibold text-slate-900 font-mono">{hovered.quarter}</span>
          <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums">
            <span>Эрэлт: {hovered.demandUnits} нэгж</span>
            <span>Нийлүүлэлт: {hovered.supplyUnits} нэгж</span>
            <span className="text-amber-700 font-medium">
              Дутагдал: {hovered.demandUnits - hovered.supplyUnits} нэгж
            </span>
            <span>Нийт дүн: ${hovered.marketValueMUsd.toFixed(1)} сая</span>
          </div>
        </div>
      )}
    </div>
  );
}

interface PriceIndexChartProps {
  data: QuarterlyTrendPoint[];
}

export function PriceIndexChart({ data }: PriceIndexChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 760;
  const height = 250;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 36;
  const innerWidth = width - padLeft - padRight;
  const innerHeight = height - padTop - padBottom;

  const minVal = 90;
  const maxVal = 122;

  const getX = (idx: number) =>
    padLeft + (data.length > 1 ? (idx / (data.length - 1)) * innerWidth : innerWidth / 2);
  const getY = (val: number) =>
    padTop + innerHeight - ((val - minVal) / (maxVal - minVal)) * innerHeight;

  const newPoints = data.map((d, i) => `${getX(i)},${getY(d.newPriceIndex)}`).join(' ');
  const usedPoints = data.map((d, i) => `${getX(i)},${getY(d.usedPriceIndex)}`).join(' ');

  const yTicks = [90, 98, 106, 114, 122];
  const hovered = hoveredIdx !== null ? data[hoveredIdx] : data[data.length - 1];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#E2E8F0" strokeWidth="1" />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[11px] font-mono tabular-nums">
                {tick}
              </text>
            </g>
          );
        })}

        <polyline fill="none" stroke="#0F172A" strokeWidth="2.5" points={newPoints} />
        <polyline fill="none" stroke="#D97706" strokeWidth="2.5" strokeDasharray="5 4" points={usedPoints} />

        {data.map((d, i) => {
          const cx = getX(i);
          const isHovered = hoveredIdx === i;
          return (
            <g
              key={d.quarter}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect x={cx - 24} y={padTop} width="48" height={innerHeight} fill="transparent" />
              {isHovered && (
                <line x1={cx} y1={padTop} x2={cx} y2={padTop + innerHeight} stroke="#CBD5E1" strokeWidth="1" />
              )}
              <circle
                cx={cx}
                cy={getY(d.newPriceIndex)}
                r={isHovered ? 5 : 3.5}
                fill="#0F172A"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <circle
                cx={cx}
                cy={getY(d.usedPriceIndex)}
                r={isHovered ? 5 : 3.5}
                fill="#D97706"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                className={`text-[11px] font-mono tabular-nums ${
                  isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                }`}
              >
                {d.quarter}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-3 text-xs text-slate-700">
          <span className="font-mono font-semibold text-slate-900">
            Суурь индекс 2024 Q4 = 100 · {hovered.quarter}
          </span>
          <div className="flex items-center gap-5 font-mono tabular-nums">
            <span className="text-slate-900">Шинэ техник: {hovered.newPriceIndex.toFixed(1)}</span>
            <span className="text-amber-700">Ашигласан техник: {hovered.usedPriceIndex.toFixed(1)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
