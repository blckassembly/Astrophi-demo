import React from 'react';
import { ArrowRight, ArrowUpRight, CheckCircle2, Clock, Layers, Webhook } from 'lucide-react';
import {
  FundingCase,
  FundingCaseStage,
  NavSection,
  PartnerProfile,
  TokenizedStock,
} from '../types/astrophi';
import {
  formatCompactUsd,
  formatPct,
  formatShortDate,
  formatStageLabel,
  formatUsd,
  getStageTextClass,
} from '../utils/format';
import { TreasuryPerformanceChart } from './TreasuryPerformanceChart';
import { AstrophiButton, AstrophiPanel, AstrophiStatTile } from './ui/AstrophiSystem';

interface OverviewViewProps {
  cases: FundingCase[];
  stocks: TokenizedStock[];
  partners: PartnerProfile[];
  onNavigate: (section: NavSection) => void;
  onSelectCase: (caseId: string) => void;
  onFilterCasesByStage: (stage: FundingCaseStage | 'all') => void;
  onOpenWebhookModal: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  cases,
  stocks,
  partners,
  onNavigate,
  onSelectCase,
  onFilterCasesByStage,
  onOpenWebhookModal,
}) => {
  const totalTreasuryValue = stocks.reduce((sum, s) => sum + s.sharesHeld * s.priceUsd, 0);
  const totalCostBasis = stocks.reduce((sum, s) => sum + s.sharesHeld * s.avgCostUsd, 0);
  const unrealizedGainUsd = totalTreasuryValue - totalCostBasis;
  const unrealizedGainPct = totalCostBasis > 0 ? (unrealizedGainUsd / totalCostBasis) * 100 : 0;

  const disbursedCases = cases.filter((c) => c.stage === 'supplier_paid' || c.stage === 'settled');
  const totalSupplierDisbursed = disbursedCases.reduce((sum, c) => sum + c.supplierPayoutUsd, 0);

  const awaitingCases = cases.filter(
    (c) => c.stage === 'awaiting_partner' || c.stage === 'pre_assessed'
  );
  const awaitingVolume = awaitingCases.reduce((sum, c) => sum + c.orderPaidUsd, 0);

  const preAssessedCount = cases.filter((c) => c.stage === 'pre_assessed').length;
  const partnerQueueCount = cases.filter((c) => c.stage === 'awaiting_partner').length;
  const heldOnBaseCount = cases.filter((c) => c.stage === 'supplier_paid').length;
  const heldOnBaseVolume = cases
    .filter((c) => c.stage === 'supplier_paid')
    .reduce((sum, c) => sum + c.treasuryBalanceUsd, 0);

  // Signature Astrophi 4-stage chromatic progression
  const flowStages = [
    {
      code: 'ORDER',
      title: 'Wholesale Order Paid',
      detail: 'Webhook fires & opens a funding case',
      metric: `${cases.length} orders logged`,
      surfaceClass: 'bg-[#ddd6ff] text-[#12141a]',
      iconBg: 'bg-white/75 text-[#6c4dff]',
      icon: Webhook,
      onClick: onOpenWebhookModal,
      cta: 'Fire test webhook',
    },
    {
      code: 'PROOF',
      title: 'System Pre-Assessment',
      detail: 'KYB, margin buffer & Base liquidity checks',
      metric: `${preAssessedCount + partnerQueueCount} verified`,
      surfaceClass: 'bg-[#bfe6ff] text-[#12141a]',
      iconBg: 'bg-white/75 text-[#0052FF]',
      icon: CheckCircle2,
      onClick: () => onFilterCasesByStage('pre_assessed'),
      cta: 'Inspect checks',
    },
    {
      code: 'PARTNER',
      title: 'Partner Approval',
      detail: 'Lending partner confirms payout & basket',
      metric: `${partnerQueueCount} awaiting (${formatCompactUsd(awaitingVolume)})`,
      surfaceClass: 'bg-[#c4f968] text-[#12141a]',
      iconBg: 'bg-[#12141a]/10 text-[#12141a]',
      icon: Clock,
      onClick: () => onFilterCasesByStage('awaiting_partner'),
      cta: 'Review queue',
    },
    {
      code: 'BASE STOCKS',
      title: 'Supplier Paid · Held on Base',
      detail: 'Supplier paid while balance sits in Base equities',
      metric: `${heldOnBaseCount} active (${formatCompactUsd(heldOnBaseVolume)})`,
      surfaceClass: 'bg-[#ff8a75] text-[#12141a]',
      iconBg: 'bg-white/75 text-[#12141a]',
      icon: Layers,
      onClick: () => onNavigate('treasury'),
      cta: 'Open Base vault',
    },
  ];

  const sortedStocks = [...stocks].sort(
    (a, b) => b.sharesHeld * b.priceUsd - a.sharesHeld * a.priceUsd
  );

  return (
    <div className="space-y-6">
      {/* Astrophi Editorial Hero Strip */}
      <div className="rounded-[28px] border border-[#12141a]/10 bg-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-[#6c4dff]">
            Wholesale Funding · Tokenized Stocks on Base
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#12141a] mt-2 text-balance">
            Fund the wholesale order, pay the supplier, and hold the balance in tokenized stocks on Base.
          </h2>
          <p className="text-sm text-[#12141a]/70 mt-3 leading-relaxed">
            Every paid wholesale order triggers a signed webhook that opens a funding case, pre-assesses risk and Base pool liquidity, routes to a capital partner for sign-off, and parks working capital in tokenized equities rather than idle stablecoins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <AstrophiButton variant="ink" onClick={onOpenWebhookModal}>
            <Webhook className="w-3.5 h-3.5" />
            Simulate Paid Order
          </AstrophiButton>
          <AstrophiButton variant="outline" onClick={() => onFilterCasesByStage('awaiting_partner')}>
            Partner Queue ({partnerQueueCount})
            <ArrowRight className="w-3.5 h-3.5" />
          </AstrophiButton>
        </div>
      </div>

      {/* Top 4-column KPI Strip (Astrophi Stat Tiles) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <AstrophiStatTile
          label="Held in Base Tokenized Stocks"
          value={formatUsd(totalTreasuryValue)}
          accent="base"
          hint={
            <span className="flex items-center gap-2">
              <span
                className={`font-mono tabular-nums font-semibold ${
                  unrealizedGainUsd >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {unrealizedGainUsd >= 0 ? '+' : ''}
                {formatUsd(unrealizedGainUsd)} ({formatPct(unrealizedGainPct)})
              </span>
              <span aria-hidden="true">·</span>
              <span>vs. idle USDC</span>
            </span>
          }
        />

        <AstrophiStatTile
          label="Supplier Payouts Disbursed"
          value={formatUsd(totalSupplierDisbursed)}
          hint={
            <span className="flex items-center gap-2">
              <span className="font-mono tabular-nums font-medium text-[#12141a]">
                {disbursedCases.length} orders
              </span>
              <span aria-hidden="true">·</span>
              <span>Wire & SEPA instant</span>
            </span>
          }
        />

        <AstrophiStatTile
          label="Awaiting Partner Approval"
          value={`${awaitingCases.length} ${awaitingCases.length === 1 ? 'case' : 'cases'}`}
          accent="violet"
          hint={
            <span className="flex items-center gap-2">
              <span className="font-mono tabular-nums font-semibold text-[#6c4dff]">
                {formatUsd(awaitingVolume)}
              </span>
              <span aria-hidden="true">·</span>
              <span>Pre-assessed & ready</span>
            </span>
          }
        />

        <AstrophiStatTile
          label="Active Base Equity Basket"
          value={`${stocks.length} tickers`}
          hint="bSPY · bAAPL · bMSFT · bNVDA · bQQQ · bCOIN"
        />
      </div>

      {/* Iconic Astrophi 4-Stage Color Flow Strip */}
      <section className="rounded-[28px] border border-[#12141a]/10 bg-white p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-1 pb-4">
          <h2 className="font-serif text-xl text-[#12141a]">
            From wholesale payment webhook to Base equity balance
          </h2>
          <span className="text-xs text-[#12141a]/60">
            Click any stage to inspect or act on live cases
          </span>
        </div>

        <div className="flex flex-col lg:flex-row items-stretch gap-3">
          {flowStages.map((stage, idx) => {
            const Icon = stage.icon;
            return (
              <React.Fragment key={stage.code}>
                <button
                  type="button"
                  onClick={stage.onClick}
                  className={`flex-1 text-left rounded-2xl p-4 transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-4 ${stage.surfaceClass}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-extrabold tracking-[0.14em]">
                        {stage.code}
                      </span>
                      <span
                        className={`w-8 h-8 rounded-full grid place-items-center shrink-0 ${stage.iconBg}`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="font-display text-base font-extrabold tracking-tight mt-3">
                      {stage.title}
                    </div>
                    <p className="text-xs text-[#12141a]/75 mt-1 leading-relaxed">
                      {stage.detail}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#12141a]/10 flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono tabular-nums font-semibold">{stage.metric}</span>
                    <span className="font-semibold underline underline-offset-2 whitespace-nowrap">
                      {stage.cta}
                    </span>
                  </div>
                </button>

                {idx < flowStages.length - 1 && (
                  <div className="hidden lg:flex items-center justify-center text-[#12141a]/35 shrink-0">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* Main Analytics Split: Performance Chart (8 cols) + Base Equity Vault (4 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8">
          <TreasuryPerformanceChart
            currentTreasuryUsd={totalTreasuryValue}
            currentCostBasisUsd={totalCostBasis}
          />
        </div>

        <AstrophiPanel className="xl:col-span-4 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-[#12141a]/10">
              <div>
                <h2 className="font-serif text-xl text-[#12141a]">Base Equity Vault</h2>
                <p className="text-xs text-[#12141a]/60 mt-0.5">
                  Tokenized stocks backing active orders
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('treasury')}
                className="text-xs font-semibold text-[#6c4dff] hover:text-[#12141a] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="divide-y divide-[#12141a]/8 mt-2">
              {sortedStocks.map((stock) => {
                const value = stock.sharesHeld * stock.priceUsd;
                const weight = totalTreasuryValue > 0 ? (value / totalTreasuryValue) * 100 : 0;
                return (
                  <div key={stock.symbol} className="py-3">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-mono font-semibold text-[#12141a]">
                          {stock.symbol}
                        </span>
                        <span className="text-xs text-[#12141a]/55 truncate">
                          {stock.underlyingTicker}
                        </span>
                      </div>
                      <div className="font-mono tabular-nums font-semibold text-[#12141a] shrink-0">
                        {formatUsd(value)}
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs mt-1">
                      <span className="font-mono tabular-nums text-[#12141a]/55">
                        {stock.sharesHeld.toFixed(2)} sh · {formatUsd(stock.priceUsd, 2)}
                      </span>
                      <span
                        className={`font-mono tabular-nums ${
                          stock.change24hPct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatPct(stock.change24hPct)} · {weight.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#faf7f2] rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full bg-[#6c4dff] rounded-full"
                        style={{ width: `${Math.min(weight, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-[#12141a]/10 flex items-center justify-between text-xs text-[#12141a]/60">
            <span>Custody settlement rail</span>
            <span className="font-mono text-[#12141a]">Base Mainnet (Chain 8453)</span>
          </div>
        </AstrophiPanel>
      </div>

      {/* Astrophi Two-Column Chromatic Narrative Split (#ece8ff Violet + #c4f968 Lime) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-[28px] bg-[#ece8ff] p-7">
          <h3 className="font-display text-2xl font-extrabold tracking-tight text-[#12141a]">
            Automated pre-assessment, partner sign-off
          </h3>
          <p className="mt-2.5 text-sm text-[#12141a]/75 leading-relaxed">
            Incoming wholesale order webhooks are verified once and checked against supplier KYB, advance margin buffers, and Base equity pool depth. Capital partners review the memo and make the final payout call.
          </p>
        </div>
        <div className="rounded-[28px] bg-[#c4f968] p-7">
          <h3 className="font-display text-2xl font-extrabold tracking-tight text-[#12141a]">
            Balance sits in tokenized stocks, not idle USDC
          </h3>
          <p className="mt-2.5 text-sm text-[#12141a]/80 leading-relaxed">
            Once the supplier is paid, the remaining wholesale balance stays productive in liquid tokenized stocks on Base (bSPY, bAAPL, bMSFT, bNVDA, bQQQ, bCOIN) until the net-terms cycle settles.
          </p>
        </div>
      </section>

      {/* Funding Cases Table */}
      <AstrophiPanel className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[#12141a]/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl text-[#12141a]">
              Funding Cases & Partner Queue
            </h2>
            <p className="text-xs text-[#12141a]/60 mt-0.5">
              Select any case to inspect pre-assessment checks, approve supplier payout, or review Base stock holdings
            </p>
          </div>
          <button
            type="button"
            onClick={() => onFilterCasesByStage('all')}
            className="text-xs font-semibold text-[#6c4dff] hover:text-[#12141a] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            All funding cases ({cases.length})
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#12141a]/10 bg-[#faf7f2] text-[11px] font-semibold text-[#12141a]/60">
                <th className="py-2.5 px-6 whitespace-nowrap">Case / Order</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Buyer & Supplier</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Order Paid</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Supplier Payout</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Base Stock Basket</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Partner</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Stage</th>
                <th className="py-2.5 px-6 whitespace-nowrap text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#12141a]/8 text-sm">
              {cases.slice(0, 6).map((c) => {
                const partner = partners.find((p) => p.id === c.assignedPartnerId);
                return (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCase(c.id)}
                    className="hover:bg-[#faf7f2] transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <div className="font-mono font-semibold text-[#12141a]">{c.id}</div>
                      <div className="text-xs text-[#12141a]/55 font-mono">
                        {c.orderNumber} · {formatShortDate(c.createdAt)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#12141a]">{c.buyerName}</div>
                      <div className="text-xs text-[#12141a]/60">Supplier: {c.supplierName}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#12141a] whitespace-nowrap">
                      {formatUsd(c.orderPaidUsd)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#12141a]/75 whitespace-nowrap">
                      {formatUsd(c.supplierPayoutUsd)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs text-[#12141a]/80">
                        {c.allocations.map((a) => `${a.symbol} ${a.weightPct}%`).join(' · ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {partner && (
                        <div className="flex items-center gap-2">
                          <img
                            src={partner.avatarUrl}
                            alt={partner.name}
                            referrerPolicy="no-referrer"
                            className="w-6 h-6 rounded-full object-cover bg-slate-200 shrink-0"
                          />
                          <span className="text-xs text-[#12141a]/80">{partner.name}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`text-xs font-semibold ${getStageTextClass(c.stage)}`}>
                        {formatStageLabel(c.stage)}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCase(c.id);
                        }}
                        className="text-xs font-semibold text-[#6c4dff] hover:text-[#12141a] whitespace-nowrap cursor-pointer"
                      >
                        {c.stage === 'awaiting_partner' ? 'Approve & Pay' : 'Inspect'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </AstrophiPanel>
    </div>
  );
};
