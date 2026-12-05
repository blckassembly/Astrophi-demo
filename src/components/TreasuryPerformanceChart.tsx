import React, { useMemo, useState } from 'react';
import { TREASURY_HISTORY } from '../data/initialData';
import { formatCompactUsd, formatPct, formatUsd } from '../utils/format';
import { AstrophiPanel, AstrophiSegmentedTabs } from './ui/AstrophiSystem';

interface TreasuryPerformanceChartProps {
  currentTreasuryUsd: number;
  currentCostBasisUsd: number;
}

type RangeKey = '30D' | '90D' | 'YTD';

export const TreasuryPerformanceChart: React.FC<TreasuryPerformanceChartProps> = ({
  currentTreasuryUsd,
  currentCostBasisUsd,
}) => {
  const [range, setRange] = useState<RangeKey>('30D');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = useMemo(() => {
    const baseSeries = TREASURY_HISTORY[range];
    return baseSeries.map((pt, idx) =>
      idx === baseSeries.length - 1
        ? {
            ...pt,
            baseStocksUsd: Math.round(currentTreasuryUsd),
            stablecoinBaselineUsd: Math.round(currentCostBasisUsd),
          }
        : pt
    );
  }, [range, currentTreasuryUsd, currentCostBasisUsd]);

  const width = 680;
  const height = 248;
  const padLeft = 56;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const allValues = points.flatMap((p) => [p.baseStocksUsd, p.stablecoinBaselineUsd]);
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const paddingVal = Math.max((rawMax - rawMin) * 0.14, 15000);
  const minVal = Math.floor((rawMin - paddingVal) / 10000) * 10000;
  const maxVal = Math.ceil((rawMax + paddingVal) / 10000) * 10000;

  const getX = (i: number) =>
    padLeft + (points.length > 1 ? (i / (points.length - 1)) * innerW : innerW / 2);
  const getY = (val: number) =>
    padTop + innerH - ((val - minVal) / Math.max(maxVal - minVal, 1)) * innerH;

  const stockPath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.baseStocksUsd).toFixed(1)}`)
    .join(' ');

  const stablePath = points
    .map(
      (p, i) =>
        `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.stablecoinBaselineUsd).toFixed(1)}`
    )
    .join(' ');

  const areaPath = `${stockPath} L ${getX(points.length - 1).toFixed(1)} ${(padTop + innerH).toFixed(
    1
  )} L ${getX(0).toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  const yTicks = [0, 0.33, 0.66, 1].map((t) => minVal + t * (maxVal - minVal));

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];
  const spreadUsd = activePoint.baseStocksUsd - activePoint.stablecoinBaselineUsd;
  const spreadPct =
    activePoint.stablecoinBaselineUsd > 0
      ? (spreadUsd / activePoint.stablecoinBaselineUsd) * 100
      : 0;

  return (
    <AstrophiPanel className="p-6 flex flex-col justify-between h-full">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-[#12141a]/10">
        <div>
          <h2 className="font-serif text-xl text-[#12141a]">
            Tokenized Stocks on Base vs. Idle Stablecoins
          </h2>
          <p className="text-xs text-[#12141a]/60 mt-1">
            Active wholesale balances held in Base equities compared against static USDC settlement
          </p>
        </div>

        <AstrophiSegmentedTabs
          items={[
            { key: '30D', label: '30D' },
            { key: '90D', label: '90D' },
            { key: 'YTD', label: 'YTD' },
          ]}
          activeKey={range}
          onChange={setRange}
        />
      </div>

      {/* Live readout bar */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 py-4">
        <div className="flex flex-wrap items-baseline gap-6">
          <div>
            <div className="text-xs text-[#12141a]/60">
              Base Tokenized Stocks ({activePoint.dateLabel})
            </div>
            <div className="font-mono tabular-nums text-xl font-semibold text-[#12141a] mt-0.5">
              {formatUsd(activePoint.baseStocksUsd)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#12141a]/60">Idle USDC Baseline</div>
            <div className="font-mono tabular-nums text-base font-medium text-[#12141a]/65 mt-0.5">
              {formatUsd(activePoint.stablecoinBaselineUsd)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#12141a]/60">Equity Spread Advantage</div>
            <div
              className={`font-mono tabular-nums text-base font-semibold mt-0.5 ${
                spreadUsd >= 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {spreadUsd >= 0 ? '+' : ''}
              {formatUsd(spreadUsd)} ({formatPct(spreadPct)})
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#12141a]/70">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3 h-0.5 bg-[#6c4dff] inline-block" />
            Base Tokenized Stocks
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3 h-0.5 border-t border-dashed border-[#12141a]/45 inline-block" />
            Idle USDC
          </span>
        </div>
      </div>

      {/* Precision SVG Chart */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="Chart comparing Base tokenized stock balance against idle stablecoin baseline"
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="astrophiEquityArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6c4dff" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#6c4dff" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((val, idx) => {
            const y = getY(val);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(18, 20, 26, 0.08)"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#12141a]/45 text-[10px] font-mono tabular-nums"
                >
                  {formatCompactUsd(val)}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#astrophiEquityArea)" />

          <path
            d={stablePath}
            fill="none"
            stroke="rgba(18, 20, 26, 0.35)"
            strokeWidth="1.75"
            strokeDasharray="4 4"
          />

          <path d={stockPath} fill="none" stroke="#6c4dff" strokeWidth="2.5" />

          {points.map((pt, i) => {
            const x = getX(i);
            const yStock = getY(pt.baseStocksUsd);
            const yStable = getY(pt.stablecoinBaselineUsd);
            const isHovered = hoverIdx === i;
            const colW = innerW / Math.max(points.length - 1, 1);

            return (
              <g key={pt.dateLabel}>
                {isHovered && (
                  <>
                    <line
                      x1={x}
                      y1={padTop}
                      x2={x}
                      y2={padTop + innerH}
                      stroke="rgba(18, 20, 26, 0.2)"
                      strokeWidth="1"
                    />
                    <circle
                      cx={x}
                      cy={yStable}
                      r="3.5"
                      fill="#FFFFFF"
                      stroke="#12141a"
                      strokeOpacity="0.55"
                      strokeWidth="1.75"
                    />
                    <circle
                      cx={x}
                      cy={yStock}
                      r="5"
                      fill="#6c4dff"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </>
                )}

                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  className={`text-[10px] font-mono ${
                    isHovered ? 'fill-[#12141a] font-semibold' : 'fill-[#12141a]/45'
                  }`}
                >
                  {pt.dateLabel}
                </text>

                <rect
                  x={x - colW / 2}
                  y={padTop}
                  width={colW}
                  height={innerH + padBottom}
                  fill="transparent"
                  className="cursor-crosshair"
                  onMouseEnter={() => setHoverIdx(i)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </AstrophiPanel>
  );
};
