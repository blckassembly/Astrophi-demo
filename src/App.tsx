import React, { useCallback, useState } from 'react';
import {
  FileSpreadsheet,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Menu,
  Webhook,
  X,
} from 'lucide-react';
import {
  INITIAL_CASES,
  INITIAL_LEDGER,
  INITIAL_STOCKS,
  INITIAL_WEBHOOKS,
  PARTNERS,
} from './data/initialData';
import {
  FundingCase,
  FundingCaseStage,
  LedgerEntry,
  NavSection,
  StockAllocation,
  StockSymbol,
  TokenizedStock,
  WebhookEvent,
} from './types/astrophi';
import { formatUsd, generateBaseTxHash } from './utils/format';
import { OverviewView } from './components/OverviewView';
import { FundingCasesView } from './components/FundingCasesView';
import { BaseTreasuryView } from './components/BaseTreasuryView';
import { WebhookStreamView } from './components/WebhookStreamView';
import { LedgerView } from './components/LedgerView';
import { WebhookModal } from './components/WebhookModal';
import { AstrophiButton, AstrophiWordmark } from './components/ui/AstrophiSystem';

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cases, setCases] = useState<FundingCase[]>(INITIAL_CASES);
  const [stocks, setStocks] = useState<TokenizedStock[]>(INITIAL_STOCKS);
  const [webhooks, setWebhooks] = useState<WebhookEvent[]>(INITIAL_WEBHOOKS);
  const [ledger, setLedger] = useState<LedgerEntry[]>(INITIAL_LEDGER);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(INITIAL_CASES[0]?.id ?? null);
  const [stageFilter, setStageFilter] = useState<FundingCaseStage | 'all'>('all');
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  const handleOpenCase = (caseId: string) => {
    setSelectedCaseId(caseId);
    setStageFilter('all');
    setActiveNav('cases');
    setMobileNavOpen(false);
  };

  const handleFilterCasesByStage = (stage: FundingCaseStage | 'all') => {
    setStageFilter(stage);
    setActiveNav('cases');
    setMobileNavOpen(false);
  };

  const handleTriggerOrderPaid = (input: {
    buyerName: string;
    buyerLocation: string;
    supplierName: string;
    supplierBankRef: string;
    productCategory: string;
    sourceChannel: FundingCase['sourceChannel'];
    orderPaidUsd: number;
    netTermsDays: number;
    basket: { symbol: StockSymbol; weightPct: number }[];
  }) => {
    const nowIso = new Date().toISOString();
    const nextNum = 2050 + cases.length;
    const caseId = `FC-${nextNum}`;
    const orderNumber = `WH-${88420 + cases.length * 7}`;
    const webhookId = `wh_evt_${Math.random().toString(16).slice(2, 8)}`;
    const advanceRatePct = input.orderPaidUsd > 150000 ? 80 : 82;
    const supplierPayoutUsd = Math.round((input.orderPaidUsd * advanceRatePct) / 100);

    const allocations: StockAllocation[] = input.basket.map((b) => {
      const stock = stocks.find((s) => s.symbol === b.symbol);
      const price = stock?.priceUsd ?? 200;
      const allocatedUsd = Math.round((input.orderPaidUsd * b.weightPct) / 100);
      return {
        symbol: b.symbol,
        weightPct: b.weightPct,
        allocatedUsd,
        sharesEstimated: Number((allocatedUsd / price).toFixed(2)),
        entryPriceUsd: price,
      };
    });

    const newCase: FundingCase = {
      id: caseId,
      orderNumber,
      webhookId,
      sourceChannel: input.sourceChannel,
      buyerName: input.buyerName,
      buyerLocation: input.buyerLocation,
      supplierName: input.supplierName,
      supplierBankRef: input.supplierBankRef,
      productCategory: input.productCategory,
      orderPaidUsd: input.orderPaidUsd,
      supplierPayoutUsd,
      treasuryBalanceUsd: input.orderPaidUsd,
      netTermsDays: input.netTermsDays,
      stage: 'awaiting_partner',
      createdAt: nowIso,
      updatedAt: nowIso,
      assignedPartnerId: input.orderPaidUsd > 120000 ? 'partner-elena' : 'partner-marcus',
      preAssessment: {
        riskTier: 'Tier A',
        advanceRatePct,
        recommendedPayoutUsd: supplierPayoutUsd,
        treasuryReserveUsd: input.orderPaidUsd,
        estimatedEquityHoldDays: input.netTermsDays,
        assessedAt: nowIso,
        summary: `Webhook verified from ${input.sourceChannel}. Automated pre-assessment passed all 4 checks; ready for partner approval to pay ${input.supplierName} while holding ${formatUsd(input.orderPaidUsd)} in Base tokenized stocks.`,
        checks: [
          {
            id: 'chk-1',
            label: 'Payment Webhook Signature',
            detail: `HMAC-SHA256 verified against ${input.sourceChannel}`,
            passed: true,
          },
          {
            id: 'chk-2',
            label: 'Supplier KYB & Sanctions',
            detail: `${input.supplierName} cleared for instant payout`,
            passed: true,
          },
          {
            id: 'chk-3',
            label: 'Base Stock Pool Liquidity',
            detail: `${allocations.map((a) => a.symbol).join(' + ')} swap depth verified on Base`,
            passed: true,
          },
          {
            id: 'chk-4',
            label: 'Collateral & Margin Buffer',
            detail: `${100 - advanceRatePct}% spread buffer satisfies equity treasury policy`,
            passed: true,
          },
        ],
      },
      allocations,
    };

    const newWebhook: WebhookEvent = {
      id: webhookId,
      eventType: 'wholesale.order.paid',
      caseId,
      orderNumber,
      source: input.sourceChannel,
      signatureVerified: true,
      httpStatus: 200,
      timestamp: nowIso,
      payload: {
        event: 'wholesale.order.paid',
        case_id: caseId,
        order_number: orderNumber,
        buyer: input.buyerName,
        supplier: input.supplierName,
        amount_usd: input.orderPaidUsd,
        net_terms_days: input.netTermsDays,
        treasury_destination: 'base_tokenized_stocks',
        target_basket: allocations.map((a) => `${a.symbol}:${a.weightPct}%`),
      },
    };

    setCases((prev) => [newCase, ...prev]);
    setWebhooks((prev) => [newWebhook, ...prev]);
    setSelectedCaseId(caseId);
    setStageFilter('all');
    setActiveNav('cases');
    showToast(`Webhook fired: ${caseId} pre-assessed and ready for partner approval.`);
  };

  const handleRunPreAssessment = (caseId: string) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, stage: 'awaiting_partner', updatedAt: new Date().toISOString() }
          : c
      )
    );
    showToast(`Pre-assessment complete for ${caseId}. Routed to partner queue.`);
  };

  const handleApproveCase = (
    caseId: string,
    partnerId: string,
    allocations: StockAllocation[],
    note: string
  ) => {
    const targetCase = cases.find((c) => c.id === caseId);
    if (!targetCase) return;

    const nowIso = new Date().toISOString();
    const txHash = generateBaseTxHash();
    const payoutRef = `PAY-${nowIso.slice(0, 10).replace(/-/g, '')}-${targetCase.orderNumber.slice(-5)}`;

    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              stage: 'supplier_paid',
              allocations,
              approvedByPartnerId: partnerId,
              approvedAt: nowIso,
              supplierPaidAt: nowIso,
              updatedAt: nowIso,
              baseTxHash: txHash,
              payoutRef,
              notes: note.trim() || undefined,
            }
          : c
      )
    );

    setStocks((prev) =>
      prev.map((stock) => {
        const match = allocations.find((a) => a.symbol === stock.symbol);
        if (!match) return stock;
        const addedShares = match.allocatedUsd / stock.priceUsd;
        const prevCost = stock.sharesHeld * stock.avgCostUsd;
        const newTotalShares = stock.sharesHeld + addedShares;
        const newAvgCost = (prevCost + match.allocatedUsd) / newTotalShares;
        return {
          ...stock,
          sharesHeld: Number(newTotalShares.toFixed(2)),
          avgCostUsd: Number(newAvgCost.toFixed(2)),
        };
      })
    );

    const totalSharesMinted = allocations.reduce((s, a) => s + a.sharesEstimated, 0);
    const mintEntry: LedgerEntry = {
      id: `LED-${9042 + ledger.length}`,
      timestamp: nowIso,
      caseId: targetCase.id,
      orderNumber: targetCase.orderNumber,
      type: 'base_stock_mint',
      counterparty: `Base Equity Vault (${allocations.map((a) => a.symbol).join(' / ')})`,
      assetLabel: allocations.map((a) => a.symbol).join(' · '),
      amountUsd: targetCase.treasuryBalanceUsd,
      sharesDelta: Number(totalSharesMinted.toFixed(2)),
      baseTxHash: txHash,
      rail: 'Base Mainnet (L2)',
      status: 'Confirmed',
    };

    const payoutEntry: LedgerEntry = {
      id: `LED-${9041 + ledger.length}`,
      timestamp: nowIso,
      caseId: targetCase.id,
      orderNumber: targetCase.orderNumber,
      type: 'supplier_payout',
      counterparty: targetCase.supplierName,
      assetLabel: 'USD Instant Disbursement',
      amountUsd: targetCase.supplierPayoutUsd,
      rail: targetCase.supplierBankRef.startsWith('SEPA')
        ? 'SEPA Instant'
        : 'FedNow / ACH Instant',
      status: 'Disbursed',
    };

    setLedger((prev) => [mintEntry, payoutEntry, ...prev]);

    const mintWebhook: WebhookEvent = {
      id: `wh_evt_${Math.random().toString(16).slice(2, 8)}`,
      eventType: 'base.stock.minted',
      caseId: targetCase.id,
      orderNumber: targetCase.orderNumber,
      source: 'Base Mainnet Relayer',
      signatureVerified: true,
      httpStatus: 200,
      timestamp: nowIso,
      payload: {
        event: 'base.stock.minted',
        case_id: targetCase.id,
        chain_id: 8453,
        tx_hash: txHash,
        supplier_paid_usd: targetCase.supplierPayoutUsd,
        held_in_base_stocks: allocations.map((a) => ({
          symbol: a.symbol,
          usd: a.allocatedUsd,
          shares: a.sharesEstimated,
        })),
      },
    };
    setWebhooks((prev) => [mintWebhook, ...prev]);

    showToast(
      `Approved ${caseId}: ${formatUsd(targetCase.supplierPayoutUsd)} sent to ${targetCase.supplierName} & ${formatUsd(targetCase.treasuryBalanceUsd)} allocated to Base tokenized stocks.`
    );
  };

  const handleDeclineCase = (caseId: string, partnerId: string, note: string) => {
    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              stage: 'declined',
              approvedByPartnerId: partnerId,
              updatedAt: new Date().toISOString(),
              notes: note.trim() || 'Declined during partner review',
            }
          : c
      )
    );
    showToast(`Case ${caseId} marked as declined.`);
  };

  const handleSettleCase = (caseId: string) => {
    const targetCase = cases.find((c) => c.id === caseId);
    if (!targetCase) return;
    const nowIso = new Date().toISOString();
    const txHash = generateBaseTxHash();

    const currentEquityValue = targetCase.allocations.reduce((sum, alloc) => {
      const live = stocks.find((s) => s.symbol === alloc.symbol);
      return sum + alloc.sharesEstimated * (live?.priceUsd ?? alloc.entryPriceUsd);
    }, 0);
    const gainUsd = Math.round(currentEquityValue - targetCase.treasuryBalanceUsd);

    setCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? { ...c, stage: 'settled', updatedAt: nowIso, baseTxHash: txHash }
          : c
      )
    );

    const settleEntry: LedgerEntry = {
      id: `LED-${9042 + ledger.length}`,
      timestamp: nowIso,
      caseId: targetCase.id,
      orderNumber: targetCase.orderNumber,
      type: 'case_settlement',
      counterparty: targetCase.buyerName,
      assetLabel: `${targetCase.allocations.map((a) => a.symbol).join(' · ')} (${gainUsd >= 0 ? '+' : ''}${formatUsd(gainUsd)})`,
      amountUsd: Math.round(currentEquityValue),
      baseTxHash: txHash,
      rail: 'Base Mainnet (L2)',
      status: 'Settled',
    };
    setLedger((prev) => [settleEntry, ...prev]);

    showToast(
      `Settled ${caseId} on Base with ${gainUsd >= 0 ? '+' : ''}${formatUsd(gainUsd)} equity return vs. idle USDC.`
    );
  };

  const handleSimulateMarketTick = () => {
    setStocks((prev) =>
      prev.map((s) => {
        const deltaPct = Number(((Math.random() * 1.8 - 0.45) / 100).toFixed(4));
        const newPrice = Number((s.priceUsd * (1 + deltaPct)).toFixed(2));
        const new24h = Number((s.change24hPct + deltaPct * 100).toFixed(2));
        return {
          ...s,
          priceUsd: newPrice,
          change24hPct: new24h,
        };
      })
    );
    showToast('Updated Base tokenized stock spot prices from oracle feed.');
  };

  const handleRebalanceStocks = (
    fromSymbol: StockSymbol,
    toSymbol: StockSymbol,
    amountUsd: number
  ) => {
    const nowIso = new Date().toISOString();
    const txHash = generateBaseTxHash();

    setStocks((prev) => {
      const from = prev.find((s) => s.symbol === fromSymbol);
      const to = prev.find((s) => s.symbol === toSymbol);
      if (!from || !to) return prev;
      const sharesOut = amountUsd / from.priceUsd;
      const sharesIn = amountUsd / to.priceUsd;

      return prev.map((s) => {
        if (s.symbol === fromSymbol) {
          return { ...s, sharesHeld: Math.max(0, Number((s.sharesHeld - sharesOut).toFixed(2))) };
        }
        if (s.symbol === toSymbol) {
          const prevCost = s.sharesHeld * s.avgCostUsd;
          const totalShares = s.sharesHeld + sharesIn;
          return {
            ...s,
            sharesHeld: Number(totalShares.toFixed(2)),
            avgCostUsd: Number(((prevCost + amountUsd) / totalShares).toFixed(2)),
          };
        }
        return s;
      });
    });

    const rebEntry: LedgerEntry = {
      id: `LED-${9042 + ledger.length}`,
      timestamp: nowIso,
      caseId: 'TREASURY',
      orderNumber: 'REBALANCE',
      type: 'base_rebalance',
      counterparty: `Base DEX Equity Router`,
      assetLabel: `${fromSymbol} → ${toSymbol}`,
      amountUsd,
      baseTxHash: txHash,
      rail: 'Base Mainnet (L2)',
      status: 'Confirmed',
    };
    setLedger((prev) => [rebEntry, ...prev]);

    showToast(`Rotated ${formatUsd(amountUsd)} from ${fromSymbol} to ${toSymbol} on Base.`);
  };

  const navItems: {
    key: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    {
      key: 'cases',
      label: 'Funding Cases',
      icon: FolderKanban,
      count: cases.filter((c) => c.stage === 'awaiting_partner').length,
    },
    { key: 'treasury', label: 'Base Treasury', icon: Layers },
    { key: 'webhooks', label: 'Webhook Stream', icon: Webhook },
    { key: 'ledger', label: 'Settlement Ledger', icon: FileSpreadsheet },
  ];

  const breadcrumbMap: Record<NavSection, string> = {
    overview: 'Overview',
    cases: selectedCaseId ? `Funding Cases / ${selectedCaseId}` : 'Funding Cases',
    treasury: 'Base Treasury',
    webhooks: 'Webhook Stream',
    ledger: 'Settlement Ledger',
  };

  const totalTreasuryValue = stocks.reduce((sum, s) => sum + s.sharesHeld * s.priceUsd, 0);

  return (
    <div className="min-h-screen bg-[#fcfaf6] text-[#12141a] flex">
      {/* Desktop Left Sidebar (252px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[252px] bg-[#faf7f2] border-r border-[#12141a]/10 shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-[#12141a]/10">
          <button
            type="button"
            onClick={() => setActiveNav('overview')}
            className="cursor-pointer"
          >
            <AstrophiWordmark />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveNav(item.key)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#12141a] text-white font-semibold'
                    : 'text-[#12141a]/70 hover:bg-white hover:text-[#12141a] font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#c4f968]' : 'text-[#12141a]/45'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`font-mono tabular-nums text-xs font-semibold ${
                      isActive ? 'text-[#c4f968]' : 'text-[#6c4dff]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 m-3 rounded-2xl bg-white border border-[#12141a]/10 space-y-1.5">
          <div className="text-[11px] font-medium text-[#12141a]/55">Base Equity Vault</div>
          <div className="font-serif text-xl font-semibold tabular-nums text-[#12141a]">
            {formatUsd(totalTreasuryValue)}
          </div>
          <div className="text-[11px] text-[#12141a]/55">
            Base Mainnet · Tokenized Equities
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#12141a]/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-50 w-64 bg-[#faf7f2] h-full border-r border-[#12141a]/10 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#12141a]/10">
              <AstrophiWordmark />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 text-[#12141a]/60 hover:text-[#12141a]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.key);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm ${
                      isActive
                        ? 'bg-[#12141a] text-white font-semibold'
                        : 'text-[#12141a]/75 hover:bg-white font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.count !== undefined && item.count > 0 && (
                      <span className="font-mono text-xs font-semibold">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb left, 1 primary action right */}
        <header className="h-16 bg-[#fcfaf6]/95 backdrop-blur-xs border-b border-[#12141a]/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-[#12141a]/70 hover:text-[#12141a]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#12141a]/45 font-medium hidden sm:inline whitespace-nowrap">
                Astrophi
              </span>
              <span className="text-[#12141a]/25 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-serif text-lg font-semibold text-[#12141a] truncate">
                {breadcrumbMap[activeNav]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <AstrophiButton variant="ink" onClick={() => setWebhookModalOpen(true)}>
              <Webhook className="w-3.5 h-3.5" />
              Simulate Order Webhook
            </AstrophiButton>
          </div>
        </header>

        {/* Action Toast Feedback */}
        {toastMessage && (
          <div className="bg-[#12141a] text-[#fcfaf6] px-4 sm:px-8 py-2.5 text-xs flex items-center justify-between gap-4">
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              className="text-[#c4f968] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeNav === 'overview' && (
            <OverviewView
              cases={cases}
              stocks={stocks}
              partners={PARTNERS}
              onNavigate={setActiveNav}
              onSelectCase={handleOpenCase}
              onFilterCasesByStage={handleFilterCasesByStage}
              onOpenWebhookModal={() => setWebhookModalOpen(true)}
            />
          )}

          {activeNav === 'cases' && (
            <FundingCasesView
              cases={cases}
              stocks={stocks}
              partners={PARTNERS}
              selectedCaseId={selectedCaseId}
              stageFilter={stageFilter}
              onSelectCase={setSelectedCaseId}
              onChangeStageFilter={setStageFilter}
              onRunPreAssessment={handleRunPreAssessment}
              onApproveCase={handleApproveCase}
              onDeclineCase={handleDeclineCase}
              onSettleCase={handleSettleCase}
              onOpenWebhookModal={() => setWebhookModalOpen(true)}
            />
          )}

          {activeNav === 'treasury' && (
            <BaseTreasuryView
              stocks={stocks}
              onSimulateMarketTick={handleSimulateMarketTick}
              onRebalanceStocks={handleRebalanceStocks}
            />
          )}

          {activeNav === 'webhooks' && (
            <WebhookStreamView
              webhooks={webhooks}
              onInspectCase={handleOpenCase}
              onOpenWebhookModal={() => setWebhookModalOpen(true)}
            />
          )}

          {activeNav === 'ledger' && (
            <LedgerView entries={ledger} onInspectCase={handleOpenCase} />
          )}
        </main>
      </div>

      {/* Wholesale Order Webhook Simulator Modal */}
      <WebhookModal
        isOpen={webhookModalOpen}
        stocks={stocks}
        onClose={() => setWebhookModalOpen(false)}
        onTriggerOrderPaid={handleTriggerOrderPaid}
      />
    </div>
  );
}
