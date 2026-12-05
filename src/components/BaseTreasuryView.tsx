import React, { useState } from 'react';
import { ArrowLeftRight, RefreshCw } from 'lucide-react';
import { StockSymbol, TokenizedStock } from '../types/astrophi';
import { formatCompactUsd, formatPct, formatUsd } from '../utils/format';
import { AstrophiButton, AstrophiPanel, AstrophiStatTile } from './ui/AstrophiSystem';

interface BaseTreasuryViewProps {
  stocks: TokenizedStock[];
  onSimulateMarketTick: () => void;
  onRebalanceStocks: (fromSymbol: StockSymbol, toSymbol: StockSymbol, amountUsd: number) => void;
}

export const BaseTreasuryView: React.FC<BaseTreasuryViewProps> = ({
  stocks,
  onSimulateMarketTick,
  onRebalanceStocks,
}) => {
  const [fromSymbol, setFromSymbol] = useState<StockSymbol>('bSPY');
  const [toSymbol, setToSymbol] = useState<StockSymbol>('bNVDA');
  const [swapAmountUsd, setSwapAmountUsd] = useState<number>(25000);
  const [swapError, setSwapError] = useState<string>('');

  const totalValueUsd = stocks.reduce((sum, s) => sum + s.sharesHeld * s.priceUsd, 0);
  const totalCostUsd = stocks.reduce((sum, s) => sum + s.sharesHeld * s.avgCostUsd, 0);
  const totalPnlUsd = totalValueUsd - totalCostUsd;
  const totalPnlPct = totalCostUsd > 0 ? (totalPnlUsd / totalCostUsd) * 100 : 0;

  const weightedYieldPct =
    totalValueUsd > 0
      ? stocks.reduce(
          (sum, s) => sum + ((s.sharesHeld * s.priceUsd) / totalValueUsd) * s.dividendYieldPct,
          0
        )
      : 0;

  const fromStock = stocks.find((s) => s.symbol === fromSymbol);
  const maxAvailableUsd = fromStock ? Math.floor(fromStock.sharesHeld * fromStock.priceUsd) : 0;

  const handleRebalance = (e: React.FormEvent) => {
    e.preventDefault();
    if (fromSymbol === toSymbol) {
      setSwapError('Select two different Base tokenized stocks to rebalance.');
      return;
    }
    if (!swapAmountUsd || swapAmountUsd <= 0) {
      setSwapError('Enter a valid USD rebalance amount.');
      return;
    }
    if (swapAmountUsd > maxAvailableUsd) {
      setSwapError(`Maximum available balance in ${fromSymbol} is ${formatUsd(maxAvailableUsd)}.`);
      return;
    }
    setSwapError('');
    onRebalanceStocks(fromSymbol, toSymbol, swapAmountUsd);
  };

  return (
    <div className="space-y-6">
      {/* Summary Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <AstrophiStatTile
          label="Total Base Equity Treasury"
          value={formatUsd(totalValueUsd)}
          accent="base"
          hint={`Cost basis ${formatUsd(totalCostUsd)} · 0% idle USDC`}
        />

        <AstrophiStatTile
          label="Unrealized Equity Return"
          value={`${totalPnlUsd >= 0 ? '+' : ''}${formatUsd(totalPnlUsd)}`}
          hint={`${formatPct(totalPnlPct)} net outperformance vs. stablecoins`}
        />

        <AstrophiStatTile
          label="Weighted Dividend Yield"
          value={`${weightedYieldPct.toFixed(2)}%`}
          accent="violet"
          hint="Auto-compounded on Base Mainnet"
        />

        <div className="rounded-2xl border border-[#12141a]/10 bg-[#ece8ff] p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#12141a]">Base Spot Oracle</div>
            <div className="text-xs text-[#12141a]/70 mt-1.5 leading-relaxed">
              Refresh live tokenized stock pricing across active wholesale cases.
            </div>
          </div>
          <div className="mt-3">
            <AstrophiButton variant="ink" size="sm" onClick={onSimulateMarketTick} className="w-full">
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Base Spot Prices
            </AstrophiButton>
          </div>
        </div>
      </div>

      {/* Main Holdings Table */}
      <AstrophiPanel className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[#12141a]/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl text-[#12141a]">
              Tokenized Stock Holdings on Base (Chain ID 8453)
            </h2>
            <p className="text-xs text-[#12141a]/60 mt-0.5">
              Working capital balances parked in liquid tokenized equities while wholesale orders settle
            </p>
          </div>
          <div className="text-xs font-mono text-[#12141a]/60">
            Vault 0xAstro...Base8453 · 6 assets
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#12141a]/10 bg-[#faf7f2] text-[11px] font-semibold text-[#12141a]/60">
                <th className="py-2.5 px-6 whitespace-nowrap">Tokenized Equity</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Base Contract</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Shares Held</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Avg Entry</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Spot Price</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">24h Change</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Market Value</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Unrealized P&L</th>
                <th className="py-2.5 px-6 whitespace-nowrap text-right">Pool Depth</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#12141a]/8 text-sm">
              {stocks.map((s) => {
                const value = s.sharesHeld * s.priceUsd;
                const cost = s.sharesHeld * s.avgCostUsd;
                const pnl = value - cost;
                const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;
                const weight = totalValueUsd > 0 ? (value / totalValueUsd) * 100 : 0;

                return (
                  <tr key={s.symbol} className="hover:bg-[#faf7f2] transition-colors">
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono font-semibold text-[#12141a]">{s.symbol}</span>
                        <span className="text-xs text-[#12141a]/55">{s.sector}</span>
                      </div>
                      <div className="text-xs text-[#12141a]/60 mt-0.5">{s.name}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#12141a]/55 whitespace-nowrap">
                      {s.baseContract}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#12141a] whitespace-nowrap">
                      {s.sharesHeld.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#12141a]/65 whitespace-nowrap">
                      {formatUsd(s.avgCostUsd, 2)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-medium text-[#12141a] whitespace-nowrap">
                      {formatUsd(s.priceUsd, 2)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                        s.change24hPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {formatPct(s.change24hPct)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-[#12141a]">{formatUsd(value)}</div>
                      <div className="text-[11px] text-[#12141a]/55">{weight.toFixed(1)}% weight</div>
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                        pnl >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      <div className="font-medium">
                        {pnl >= 0 ? '+' : ''}
                        {formatUsd(pnl)}
                      </div>
                      <div className="text-[11px]">{formatPct(pnlPct)}</div>
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono tabular-nums text-xs text-[#12141a]/55 whitespace-nowrap">
                      {formatCompactUsd(s.liquidityDepthUsd)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </AstrophiPanel>

      {/* Atomic Base Equity Rebalancer */}
      <AstrophiPanel className="p-6">
        <div className="pb-4 border-b border-[#12141a]/10">
          <h2 className="font-serif text-xl text-[#12141a]">
            Rebalance Tokenized Stocks on Base
          </h2>
          <p className="text-xs text-[#12141a]/60 mt-0.5">
            Atomically rotate treasury exposure between tokenized equities on Base Mainnet without exiting into idle stablecoins
          </p>
        </div>

        <form
          onSubmit={handleRebalance}
          className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-3">
            <label htmlFor="reb-from" className="block text-xs font-medium text-[#12141a]/70 mb-1">
              Rotate From
            </label>
            <select
              id="reb-from"
              value={fromSymbol}
              onChange={(e) => setFromSymbol(e.target.value as StockSymbol)}
              className="w-full px-3.5 py-2 text-sm bg-[#faf7f2] font-mono border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
            >
              {stocks.map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.symbol} ({formatUsd(s.sharesHeld * s.priceUsd)})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="reb-to" className="block text-xs font-medium text-[#12141a]/70 mb-1">
              Rotate Into
            </label>
            <select
              id="reb-to"
              value={toSymbol}
              onChange={(e) => setToSymbol(e.target.value as StockSymbol)}
              className="w-full px-3.5 py-2 text-sm bg-[#faf7f2] font-mono border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
            >
              {stocks.map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.symbol} ({formatUsd(s.priceUsd, 2)}/sh)
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="reb-amount" className="block text-xs font-medium text-[#12141a]/70 mb-1">
              USD Value to Rotate
            </label>
            <input
              id="reb-amount"
              type="number"
              min={1000}
              step={1000}
              max={maxAvailableUsd}
              value={swapAmountUsd}
              onChange={(e) => setSwapAmountUsd(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm bg-[#faf7f2] font-mono tabular-nums border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
            />
          </div>

          <div className="md:col-span-3">
            <AstrophiButton type="submit" variant="ink" className="w-full h-[38px]">
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Execute Base Swap
            </AstrophiButton>
          </div>
        </form>

        {swapError && <p className="text-xs text-rose-700 mt-3">{swapError}</p>}
      </AstrophiPanel>
    </div>
  );
};
