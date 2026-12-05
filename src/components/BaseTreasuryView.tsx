import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Loader2, RefreshCw, RotateCcw, Send, Wallet } from 'lucide-react';
import { StockSymbol, TokenizedStock } from '../types/astrophi';
import { formatCompactUsd, formatPct, formatShortDate, formatUsd, generateBaseTxHash, shortenHash } from '../utils/format';
import { AstrophiButton, AstrophiPanel, AstrophiStatTile } from './ui/AstrophiSystem';

interface BaseTreasuryViewProps {
  stocks: TokenizedStock[];
  onSimulateMarketTick: () => void;
  onRebalanceStocks: (fromSymbol: StockSymbol, toSymbol: StockSymbol, amountUsd: number) => void;
}

const SIMULATED_WALLET_BALANCE_USDC = 799_000;
const REAL_BASE_BALANCE_USDC = 0;

interface SimulatedWithdrawal {
  id: string;
  recipient: string;
  amountUsd: number;
  simTxHash: string;
  timestamp: string;
  status: 'Simulated · Not Settled';
}

const WITHDRAW_STEPS = [
  'Verifying recipient address on Base (Chain ID 8453)…',
  'Checking simulated workspace balance…',
  'Simulating the withdrawal broadcast…',
  'Simulation complete — nothing was sent onchain.',
];

export const BaseTreasuryView: React.FC<BaseTreasuryViewProps> = ({
  stocks,
  onSimulateMarketTick,
  onRebalanceStocks,
}) => {
  const [fromSymbol, setFromSymbol] = useState<StockSymbol>('bSPY');
  const [toSymbol, setToSymbol] = useState<StockSymbol>('bNVDA');
  const [swapAmountUsd, setSwapAmountUsd] = useState<number>(25000);
  const [swapError, setSwapError] = useState<string>('');

  // --- Simulated Base wallet (demo only — no real funds, no onchain settlement) ---
  const [walletBalanceUsdc, setWalletBalanceUsdc] = useState<number>(SIMULATED_WALLET_BALANCE_USDC);
  const [withdrawRecipient, setWithdrawRecipient] = useState<string>('');
  const [withdrawAmountUsdc, setWithdrawAmountUsdc] = useState<number>(SIMULATED_WALLET_BALANCE_USDC);
  const [withdrawError, setWithdrawError] = useState<string>('');
  const [withdrawStep, setWithdrawStep] = useState<number | null>(null);
  const [withdrawals, setWithdrawals] = useState<SimulatedWithdrawal[]>([]);
  const pendingWithdrawalRef = useRef<{ recipient: string; amountUsd: number } | null>(null);
  const isWithdrawing = withdrawStep !== null;

  useEffect(() => {
    if (withdrawStep === null) return;
    if (withdrawStep >= WITHDRAW_STEPS.length) {
      const pending = pendingWithdrawalRef.current;
      if (pending) {
        setWalletBalanceUsdc((prev) => prev - pending.amountUsd);
        setWithdrawals((prev) => [
          {
            id: `sim-wd-${Date.now()}`,
            recipient: pending.recipient,
            amountUsd: pending.amountUsd,
            simTxHash: generateBaseTxHash(),
            timestamp: new Date().toISOString(),
            status: 'Simulated · Not Settled',
          },
          ...prev,
        ]);
        pendingWithdrawalRef.current = null;
      }
      setWithdrawStep(null);
      return;
    }
    const timer = setTimeout(() => {
      setWithdrawStep((s) => (s === null ? null : s + 1));
    }, 850);
    return () => clearTimeout(timer);
  }, [withdrawStep]);

  const handleWithdraw = (e: React.FormEvent) => {
    e.preventDefault();
    const recipient = withdrawRecipient.trim();
    if (!/^0x[0-9a-fA-F]{10,}$/.test(recipient)) {
      setWithdrawError('Enter a valid Base address (it starts with 0x).');
      return;
    }
    if (!withdrawAmountUsdc || withdrawAmountUsdc <= 0) {
      setWithdrawError('Enter a valid USDC amount.');
      return;
    }
    if (withdrawAmountUsdc > walletBalanceUsdc) {
      setWithdrawError(
        `Amount exceeds the simulated wallet balance of ${formatUsd(walletBalanceUsdc)} USDC.`
      );
      return;
    }
    setWithdrawError('');
    pendingWithdrawalRef.current = { recipient, amountUsd: withdrawAmountUsdc };
    setWithdrawStep(0);
  };

  const handleResetWallet = () => {
    pendingWithdrawalRef.current = null;
    setWithdrawStep(null);
    setWalletBalanceUsdc(SIMULATED_WALLET_BALANCE_USDC);
    setWithdrawAmountUsdc(SIMULATED_WALLET_BALANCE_USDC);
    setWithdrawRecipient('');
    setWithdrawals([]);
    setWithdrawError('');
  };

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

      {/* Simulated Base Wallet — Withdraw USDC (simulation only) */}
      <AstrophiPanel className="p-6">
        <div className="pb-4 border-b border-[#12141a]/10 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-[#12141a] flex items-center gap-2">
              <Wallet className="w-5 h-5 text-[#0052FF]" />
              Simulated Base Wallet — Withdraw USDC
            </h2>
            <p className="text-xs text-[#12141a]/60 mt-0.5">
              Demo workspace wallet on Base (Chain ID 8453). Run the full withdrawal flow end-to-end — as a simulation.
            </p>
          </div>
          <AstrophiButton variant="outline" size="sm" onClick={handleResetWallet} disabled={isWithdrawing}>
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Wallet
          </AstrophiButton>
        </div>

        <div className="mt-4 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <span className="font-semibold">Simulation — no onchain settlement.</span>{' '}
          The {formatUsd(SIMULATED_WALLET_BALANCE_USDC)} USDC position exists only inside this demo
          workspace. The real onchain balance on Base is {formatUsd(REAL_BASE_BALANCE_USDC)} USDC —
          check the address in a block explorer or a real wallet and it reads zero, so a live transfer
          could never execute. Reset restores the simulated balance to{' '}
          {formatUsd(SIMULATED_WALLET_BALANCE_USDC)} USDC.
        </div>

        <div className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-4 rounded-2xl border border-[#12141a]/10 bg-[#faf7f2] p-4">
            <div className="text-xs font-medium text-[#12141a]/60">Simulated Wallet Balance</div>
            <div className="font-serif text-3xl font-semibold tracking-tight tabular-nums mt-1.5 text-[#0052FF]">
              {formatUsd(walletBalanceUsdc)} <span className="text-base font-sans font-semibold">USDC</span>
            </div>
            <div className="mt-2 text-xs text-[#12141a]/60">
              Real Base balance (onchain): {formatUsd(REAL_BASE_BALANCE_USDC)} USDC
            </div>
            <div className="text-xs text-[#12141a]/60">
              Withdrawn in this session: {formatUsd(SIMULATED_WALLET_BALANCE_USDC - walletBalanceUsdc)} USDC
            </div>
          </div>

          <form onSubmit={handleWithdraw} className="md:col-span-8 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5">
              <label htmlFor="wd-recipient" className="block text-xs font-medium text-[#12141a]/70 mb-1">
                Recipient Base Address
              </label>
              <input
                id="wd-recipient"
                type="text"
                spellCheck={false}
                placeholder="0x96D…"
                value={withdrawRecipient}
                onChange={(e) => setWithdrawRecipient(e.target.value)}
                disabled={isWithdrawing}
                className="w-full px-3.5 py-2 text-sm bg-[#faf7f2] font-mono border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff] disabled:opacity-50"
              />
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="wd-amount" className="block text-xs font-medium text-[#12141a]/70 mb-1">
                Amount (USDC)
              </label>
              <div className="flex gap-2">
                <input
                  id="wd-amount"
                  type="number"
                  min={1}
                  step={1000}
                  max={walletBalanceUsdc}
                  value={withdrawAmountUsdc}
                  onChange={(e) => setWithdrawAmountUsdc(Number(e.target.value))}
                  disabled={isWithdrawing}
                  className="w-full px-3.5 py-2 text-sm bg-[#faf7f2] font-mono tabular-nums border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff] disabled:opacity-50"
                />
                <AstrophiButton
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-[38px]"
                  onClick={() => setWithdrawAmountUsdc(walletBalanceUsdc)}
                  disabled={isWithdrawing || walletBalanceUsdc <= 0}
                >
                  Max
                </AstrophiButton>
              </div>
            </div>

            <div className="sm:col-span-3">
              <AstrophiButton
                type="submit"
                variant="base"
                className="w-full h-[38px]"
                disabled={isWithdrawing || walletBalanceUsdc <= 0}
              >
                {isWithdrawing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                {isWithdrawing ? 'Simulating…' : 'Withdraw (Simulated)'}
              </AstrophiButton>
            </div>
          </form>
        </div>

        {withdrawError && <p className="text-xs text-rose-700 mt-3">{withdrawError}</p>}

        {isWithdrawing && (
          <ul className="mt-4 space-y-1.5">
            {WITHDRAW_STEPS.map((step, i) => (
              <li key={step} className="flex items-center gap-2 text-xs">
                {withdrawStep !== null && i < withdrawStep ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : withdrawStep === i ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0052FF] shrink-0" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full border border-[#12141a]/20 shrink-0" />
                )}
                <span className={withdrawStep !== null && i <= withdrawStep ? 'text-[#12141a]' : 'text-[#12141a]/45'}>
                  {step}
                </span>
              </li>
            ))}
          </ul>
        )}

        {withdrawals.length > 0 && (
          <div className="mt-5 border-t border-[#12141a]/10 pt-4">
            <div className="text-xs font-semibold text-[#12141a]/70 mb-2">Simulated Withdrawals</div>
            <ul className="divide-y divide-[#12141a]/8">
              {withdrawals.map((w) => (
                <li key={w.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm">
                  <div className="font-mono tabular-nums">
                    <span className="font-semibold text-[#12141a]">−{formatUsd(w.amountUsd)} USDC</span>
                    <span className="text-[#12141a]/55 text-xs"> → {shortenHash(w.recipient)}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#12141a]/55 font-mono">
                    <span>sim tx {shortenHash(w.simTxHash)}</span>
                    <span>{formatShortDate(w.timestamp)}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-sans font-semibold">
                      {w.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </AstrophiPanel>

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
