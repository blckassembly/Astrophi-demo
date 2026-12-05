import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ExternalLink,
  Search,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  FundingCase,
  FundingCaseStage,
  PartnerProfile,
  StockAllocation,
  StockSymbol,
  TokenizedStock,
} from '../types/astrophi';
import {
  formatPct,
  formatShortDate,
  formatStageLabel,
  formatUsd,
  getStageTextClass,
  shortenHash,
} from '../utils/format';
import {
  AstrophiButton,
  AstrophiPanel,
  AstrophiSegmentedTabs,
} from './ui/AstrophiSystem';

interface FundingCasesViewProps {
  cases: FundingCase[];
  stocks: TokenizedStock[];
  partners: PartnerProfile[];
  selectedCaseId: string | null;
  stageFilter: FundingCaseStage | 'all';
  onSelectCase: (caseId: string) => void;
  onChangeStageFilter: (stage: FundingCaseStage | 'all') => void;
  onRunPreAssessment: (caseId: string) => void;
  onApproveCase: (
    caseId: string,
    partnerId: string,
    allocations: StockAllocation[],
    note: string
  ) => void;
  onDeclineCase: (caseId: string, partnerId: string, note: string) => void;
  onSettleCase: (caseId: string) => void;
  onOpenWebhookModal: () => void;
}

const BASKET_PRESETS: {
  id: string;
  label: string;
  weights: { symbol: StockSymbol; weightPct: number }[];
}[] = [
  {
    id: 'core-index',
    label: 'Core Index (60% bSPY · 25% bAAPL · 15% bMSFT)',
    weights: [
      { symbol: 'bSPY', weightPct: 60 },
      { symbol: 'bAAPL', weightPct: 25 },
      { symbol: 'bMSFT', weightPct: 15 },
    ],
  },
  {
    id: 'growth-tech',
    label: 'Tech Growth (45% bQQQ · 35% bNVDA · 20% bMSFT)',
    weights: [
      { symbol: 'bQQQ', weightPct: 45 },
      { symbol: 'bNVDA', weightPct: 35 },
      { symbol: 'bMSFT', weightPct: 20 },
    ],
  },
  {
    id: 'base-conviction',
    label: 'Base Flagship (45% bSPY · 35% bNVDA · 20% bCOIN)',
    weights: [
      { symbol: 'bSPY', weightPct: 45 },
      { symbol: 'bNVDA', weightPct: 35 },
      { symbol: 'bCOIN', weightPct: 20 },
    ],
  },
];

export const FundingCasesView: React.FC<FundingCasesViewProps> = ({
  cases,
  stocks,
  partners,
  selectedCaseId,
  stageFilter,
  onSelectCase,
  onChangeStageFilter,
  onRunPreAssessment,
  onApproveCase,
  onDeclineCase,
  onSettleCase,
  onOpenWebhookModal,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activePartnerId, setActivePartnerId] = useState<string>(partners[0]?.id ?? 'partner-elena');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('default');
  const [approvalNote, setApprovalNote] = useState('');

  const stockMap = useMemo(() => {
    const map = new Map<StockSymbol, TokenizedStock>();
    stocks.forEach((s) => map.set(s.symbol, s));
    return map;
  }, [stocks]);

  const filteredCases = useMemo(() => {
    return cases.filter((c) => {
      const matchesStage =
        stageFilter === 'all'
          ? true
          : stageFilter === 'pre_assessed'
            ? c.stage === 'pre_assessed' || c.stage === 'webhook_received'
            : c.stage === stageFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        c.id.toLowerCase().includes(q) ||
        c.orderNumber.toLowerCase().includes(q) ||
        c.buyerName.toLowerCase().includes(q) ||
        c.supplierName.toLowerCase().includes(q);
      return matchesStage && matchesQuery;
    });
  }, [cases, stageFilter, searchQuery]);

  const activeCase = useMemo(() => {
    if (selectedCaseId) {
      const found = cases.find((c) => c.id === selectedCaseId);
      if (found) return found;
    }
    return filteredCases[0] ?? cases[0] ?? null;
  }, [cases, filteredCases, selectedCaseId]);

  const effectiveAllocations: StockAllocation[] = useMemo(() => {
    if (!activeCase) return [];
    if (selectedPresetId === 'default') return activeCase.allocations;
    const preset = BASKET_PRESETS.find((p) => p.id === selectedPresetId);
    if (!preset) return activeCase.allocations;
    return preset.weights.map((w) => {
      const stock = stockMap.get(w.symbol);
      const price = stock?.priceUsd ?? 100;
      const allocatedUsd = Math.round((activeCase.treasuryBalanceUsd * w.weightPct) / 100);
      return {
        symbol: w.symbol,
        weightPct: w.weightPct,
        allocatedUsd,
        sharesEstimated: Number((allocatedUsd / price).toFixed(2)),
        entryPriceUsd: price,
      };
    });
  }, [activeCase, selectedPresetId, stockMap]);

  const livePositionStats = useMemo(() => {
    if (!activeCase) return { currentValueUsd: 0, gainUsd: 0, gainPct: 0 };
    const currentValueUsd = activeCase.allocations.reduce((sum, alloc) => {
      const currentPrice = stockMap.get(alloc.symbol)?.priceUsd ?? alloc.entryPriceUsd;
      return sum + alloc.sharesEstimated * currentPrice;
    }, 0);
    const costBasis = activeCase.treasuryBalanceUsd;
    const gainUsd = currentValueUsd - costBasis;
    const gainPct = costBasis > 0 ? (gainUsd / costBasis) * 100 : 0;
    return { currentValueUsd, gainUsd, gainPct };
  }, [activeCase, stockMap]);

  const filterTabs: { key: FundingCaseStage | 'all'; label: string }[] = [
    { key: 'all', label: `All (${cases.length})` },
    {
      key: 'awaiting_partner',
      label: `Awaiting Partner (${cases.filter((c) => c.stage === 'awaiting_partner').length})`,
    },
    {
      key: 'supplier_paid',
      label: `Held on Base (${cases.filter((c) => c.stage === 'supplier_paid').length})`,
    },
    {
      key: 'pre_assessed',
      label: `Pre-Assessment (${cases.filter((c) => c.stage === 'pre_assessed' || c.stage === 'webhook_received').length})`,
    },
    {
      key: 'settled',
      label: `Settled (${cases.filter((c) => c.stage === 'settled').length})`,
    },
  ];

  const handleSelectRow = (caseId: string) => {
    setSelectedPresetId('default');
    setApprovalNote('');
    onSelectCase(caseId);
  };

  return (
    <div className="space-y-5">
      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <AstrophiSegmentedTabs
          items={filterTabs}
          activeKey={stageFilter}
          onChange={onChangeStageFilter}
        />

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#12141a]/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search case ID, buyer, supplier..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#12141a]/15 rounded-full text-[#12141a] placeholder:text-[#12141a]/40 focus:outline-none focus:border-[#6c4dff]"
          />
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Case List (5 cols) */}
        <AstrophiPanel className="xl:col-span-5 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#12141a]/10 flex items-center justify-between bg-[#faf7f2]">
            <span className="text-xs font-semibold text-[#12141a]/70">
              {filteredCases.length} funding {filteredCases.length === 1 ? 'case' : 'cases'}
            </span>
            <button
              type="button"
              onClick={onOpenWebhookModal}
              className="text-xs font-semibold text-[#6c4dff] hover:text-[#12141a] whitespace-nowrap cursor-pointer"
            >
              + New order webhook
            </button>
          </div>

          {filteredCases.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-serif text-lg text-[#12141a]">No funding cases match this filter</p>
              <p className="text-xs text-[#12141a]/60 mt-1">
                Trigger a wholesale order payment webhook or reset your active filters.
              </p>
              <div className="mt-4 flex items-center justify-center gap-3">
                <AstrophiButton
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('');
                    onChangeStageFilter('all');
                  }}
                >
                  Reset Filters
                </AstrophiButton>
                <AstrophiButton variant="ink" size="sm" onClick={onOpenWebhookModal}>
                  Simulate Webhook
                </AstrophiButton>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#12141a]/8">
              {filteredCases.map((c) => {
                const isSelected = activeCase?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectRow(c.id)}
                    className={`w-full text-left px-5 py-4 transition-colors cursor-pointer block ${
                      isSelected ? 'bg-[#ece8ff]/55' : 'hover:bg-[#faf7f2]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs font-semibold text-[#12141a]">
                          {c.id}
                        </span>
                        <span className="text-[#12141a]/25" aria-hidden="true">·</span>
                        <span className="font-mono text-xs text-[#12141a]/55 truncate">
                          {c.orderNumber}
                        </span>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#12141a] shrink-0">
                        {formatUsd(c.orderPaidUsd)}
                      </span>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#12141a] truncate">
                        {c.buyerName}
                      </span>
                      <span className={`text-xs font-semibold shrink-0 ${getStageTextClass(c.stage)}`}>
                        {formatStageLabel(c.stage)}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-[#12141a]/55">
                      <span className="truncate">Supplier: {c.supplierName}</span>
                      <span className="font-mono shrink-0">{c.sourceChannel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </AstrophiPanel>

        {/* Right Case Inspector & Partner Approval Workbench (7 cols) */}
        <AstrophiPanel className="xl:col-span-7 p-6 sm:p-7">
          {!activeCase ? (
            <div className="py-16 text-center text-sm text-[#12141a]/60">
              Select a funding case to inspect its webhook payload, pre-assessment, and Base tokenized stock allocation.
            </div>
          ) : (
            <div className="space-y-6">
              {/* Case Header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-[#12141a]/10">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#12141a]/60 font-mono">
                    <span className="font-semibold text-[#12141a]">{activeCase.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>Order {activeCase.orderNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeCase.sourceChannel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatShortDate(activeCase.createdAt)}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#12141a] mt-1.5">
                    {activeCase.buyerName} → {activeCase.supplierName}
                  </h2>
                  <p className="text-sm text-[#12141a]/70 mt-1">
                    {activeCase.productCategory} · Net-{activeCase.netTermsDays} wholesale cycle
                  </p>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <div className={`text-xs font-semibold ${getStageTextClass(activeCase.stage)}`}>
                    {formatStageLabel(activeCase.stage)}
                  </div>
                  <div className="font-mono text-xs text-[#12141a]/55 mt-1">
                    {activeCase.preAssessment.riskTier} · {activeCase.preAssessment.advanceRatePct}% advance
                  </div>
                </div>
              </div>

              {/* Financial Breakdown Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-[#12141a]/10">
                <div>
                  <div className="text-xs text-[#12141a]/60">Wholesale Order Paid</div>
                  <div className="font-mono tabular-nums text-lg font-semibold text-[#12141a] mt-1">
                    {formatUsd(activeCase.orderPaidUsd)}
                  </div>
                  <div className="text-xs text-[#12141a]/55 mt-0.5 font-mono">
                    Webhook {activeCase.webhookId}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#12141a]/60">Supplier Disbursement</div>
                  <div className="font-mono tabular-nums text-lg font-semibold text-[#12141a] mt-1">
                    {formatUsd(activeCase.supplierPayoutUsd)}
                  </div>
                  <div className="text-xs text-[#12141a]/55 mt-0.5 font-mono">
                    Ref {activeCase.supplierBankRef}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#12141a]/60">
                    {activeCase.stage === 'supplier_paid'
                      ? 'Live Base Stock Value'
                      : 'Target Base Stock Balance'}
                  </div>
                  <div className="font-mono tabular-nums text-lg font-semibold text-[#0052FF] mt-1">
                    {activeCase.stage === 'supplier_paid'
                      ? formatUsd(livePositionStats.currentValueUsd)
                      : formatUsd(activeCase.treasuryBalanceUsd)}
                  </div>
                  {activeCase.stage === 'supplier_paid' ? (
                    <div
                      className={`text-xs font-mono tabular-nums mt-0.5 ${
                        livePositionStats.gainUsd >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {livePositionStats.gainUsd >= 0 ? '+' : ''}
                      {formatUsd(livePositionStats.gainUsd)} ({formatPct(livePositionStats.gainPct)}) vs. USDC
                    </div>
                  ) : (
                    <div className="text-xs text-[#12141a]/55 mt-0.5">
                      Held on Base L2 (not idle USDC)
                    </div>
                  )}
                </div>
              </div>

              {/* Automated Pre-Assessment Panel with Astrophi #ece8ff Memo Block */}
              <div className="space-y-3 pb-5 border-b border-[#12141a]/10">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#6c4dff]" />
                    <h3 className="font-serif text-base font-semibold text-[#12141a]">
                      System Pre-Assessment Memo
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#12141a]/55">
                    {activeCase.preAssessment.checks.filter((c) => c.passed).length}/
                    {activeCase.preAssessment.checks.length} checks verified
                  </span>
                </div>

                <div className="rounded-2xl bg-[#ece8ff] p-4 text-xs text-[#12141a] leading-relaxed">
                  {activeCase.preAssessment.summary}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {activeCase.preAssessment.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className="flex items-start gap-2.5 py-2 border-b border-[#12141a]/8"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 mt-0.5 shrink-0 ${
                          chk.passed ? 'text-emerald-600' : 'text-amber-600'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#12141a]">{chk.label}</div>
                        <div className="text-[11px] text-[#12141a]/60 mt-0.5">{chk.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Base Tokenized Stock Allocation Section */}
              <div className="space-y-3 pb-5 border-b border-[#12141a]/10">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-base font-semibold text-[#12141a]">
                      Base Tokenized Stock Allocation
                    </h3>
                    <p className="text-xs text-[#12141a]/60 mt-0.5">
                      Balance deployed into ERC-20 tokenized stocks on Base while supplier is paid
                    </p>
                  </div>

                  {(activeCase.stage === 'awaiting_partner' ||
                    activeCase.stage === 'pre_assessed') && (
                    <select
                      aria-label="Select tokenized stock basket"
                      value={selectedPresetId}
                      onChange={(e) => setSelectedPresetId(e.target.value)}
                      className="text-xs bg-[#faf7f2] border border-[#12141a]/15 rounded-full px-3 py-1.5 text-[#12141a] font-medium focus:outline-none focus:border-[#6c4dff]"
                    >
                      <option value="default">Webhook Default Basket</option>
                      {BASKET_PRESETS.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#12141a]/10 text-[#12141a]/55">
                        <th className="py-2 pr-3 font-semibold">Tokenized Equity</th>
                        <th className="py-2 px-3 font-semibold text-right">Weight</th>
                        <th className="py-2 px-3 font-semibold text-right">Allocated USD</th>
                        <th className="py-2 px-3 font-semibold text-right">Shares on Base</th>
                        <th className="py-2 pl-3 font-semibold text-right">Spot Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#12141a]/8 font-mono tabular-nums">
                      {effectiveAllocations.map((alloc) => {
                        const liveStock = stockMap.get(alloc.symbol);
                        const spot = liveStock?.priceUsd ?? alloc.entryPriceUsd;
                        return (
                          <tr key={alloc.symbol}>
                            <td className="py-2.5 pr-3">
                              <span className="font-semibold text-[#12141a]">{alloc.symbol}</span>
                              <span className="text-[#12141a]/55 font-sans ml-2">
                                {liveStock?.name ?? alloc.symbol}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right text-[#12141a]/75">
                              {alloc.weightPct}%
                            </td>
                            <td className="py-2.5 px-3 text-right text-[#12141a] font-semibold">
                              {formatUsd(alloc.allocatedUsd)}
                            </td>
                            <td className="py-2.5 px-3 text-right text-[#12141a]/75">
                              {alloc.sharesEstimated.toFixed(2)}
                            </td>
                            <td className="py-2.5 pl-3 text-right text-[#12141a]/75">
                              {formatUsd(spot, 2)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Action / Partner Decision Area */}
              {activeCase.stage === 'webhook_received' && (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <p className="text-xs text-[#12141a]/70">
                    Webhook payload verified. Run automated pre-assessment to verify supplier KYB and Base liquidity pools.
                  </p>
                  <AstrophiButton variant="ink" onClick={() => onRunPreAssessment(activeCase.id)}>
                    Run Pre-Assessment
                  </AstrophiButton>
                </div>
              )}

              {(activeCase.stage === 'pre_assessed' || activeCase.stage === 'awaiting_partner') && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="font-serif text-base font-semibold text-[#12141a]">
                      Partner Sign-Off & Execution
                    </h3>
                    <div className="flex items-center gap-2">
                      {partners.map((p) => {
                        const isChosen = activePartnerId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setActivePartnerId(p.id)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs transition-colors cursor-pointer ${
                              isChosen
                                ? 'border-[#12141a] bg-[#12141a] text-white font-semibold'
                                : 'border-[#12141a]/15 bg-white text-[#12141a]/75 hover:bg-[#faf7f2]'
                            }`}
                          >
                            <img
                              src={p.avatarUrl}
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              className="w-5 h-5 rounded-full object-cover"
                            />
                            <span className="whitespace-nowrap">{p.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="partner-note"
                      className="block text-xs font-medium text-[#12141a]/65 mb-1.5"
                    >
                      Approval memo (optional)
                    </label>
                    <input
                      id="partner-note"
                      type="text"
                      value={approvalNote}
                      onChange={(e) => setApprovalNote(e.target.value)}
                      placeholder="e.g. Approved 82% supplier disbursement; park balance in bSPY/bAAPL on Base"
                      className="w-full px-4 py-2.5 text-sm bg-[#faf7f2] border border-[#12141a]/15 rounded-xl text-[#12141a] placeholder:text-[#12141a]/40 focus:outline-none focus:border-[#6c4dff] focus:bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <AstrophiButton
                      variant="danger"
                      onClick={() => {
                        onDeclineCase(activeCase.id, activePartnerId, approvalNote);
                        setApprovalNote('');
                      }}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Decline Case
                    </AstrophiButton>

                    <AstrophiButton
                      variant="ink"
                      onClick={() => {
                        onApproveCase(
                          activeCase.id,
                          activePartnerId,
                          effectiveAllocations,
                          approvalNote
                        );
                        setApprovalNote('');
                        setSelectedPresetId('default');
                      }}
                    >
                      <Send className="w-3.5 h-3.5" />
                      Approve, Pay Supplier & Hold in Base Stocks
                    </AstrophiButton>
                  </div>
                </div>
              )}

              {activeCase.stage === 'supplier_paid' && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#c4f968]/35 border border-[#12141a]/10 rounded-2xl p-4">
                  <div className="space-y-1 text-xs">
                    <div className="font-semibold text-[#12141a] flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-700" />
                      Supplier Disbursed & Balance Sitting in Base Tokenized Stocks
                    </div>
                    <div className="text-[#12141a]/70 font-mono">
                      Payout Ref: {activeCase.payoutRef ?? 'INSTANT-SETTLED'} · Base Tx:{' '}
                      {shortenHash(activeCase.baseTxHash)}
                    </div>
                    {activeCase.notes && (
                      <div className="text-[#12141a]/70 pt-1">Memo: {activeCase.notes}</div>
                    )}
                  </div>

                  <AstrophiButton variant="ink" size="sm" onClick={() => onSettleCase(activeCase.id)}>
                    Settle Case & Realize Gain
                  </AstrophiButton>
                </div>
              )}

              {activeCase.stage === 'settled' && (
                <div className="bg-[#faf7f2] border border-[#12141a]/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-semibold text-[#12141a]">Funding Cycle Settled</div>
                    <div className="text-[#12141a]/60 font-mono mt-0.5">
                      Base Settlement Tx: {shortenHash(activeCase.baseTxHash)}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[#12141a]/70 font-mono">
                    Base Mainnet Finalized
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </div>
              )}

              {activeCase.stage === 'declined' && (
                <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 text-xs text-rose-800">
                  Case declined by capital partner. No supplier payout or Base tokenized stock mint executed.
                </div>
              )}
            </div>
          )}
        </AstrophiPanel>
      </div>
    </div>
  );
};
