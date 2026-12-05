export type FundingCaseStage =
  | 'webhook_received'
  | 'pre_assessed'
  | 'awaiting_partner'
  | 'supplier_paid'
  | 'settled'
  | 'declined';

export type NavSection =
  | 'overview'
  | 'cases'
  | 'treasury'
  | 'webhooks'
  | 'ledger';

export type StockSymbol = 'bSPY' | 'bAAPL' | 'bMSFT' | 'bNVDA' | 'bQQQ' | 'bCOIN';

export interface TokenizedStock {
  symbol: StockSymbol;
  underlyingTicker: string;
  name: string;
  sector: string;
  baseContract: string;
  priceUsd: number;
  change24hPct: number;
  sharesHeld: number;
  avgCostUsd: number;
  liquidityDepthUsd: number;
  dividendYieldPct: number;
}

export interface StockAllocation {
  symbol: StockSymbol;
  weightPct: number;
  allocatedUsd: number;
  sharesEstimated: number;
  entryPriceUsd: number;
}

export interface PreAssessmentCheck {
  id: string;
  label: string;
  detail: string;
  passed: boolean;
}

export interface PreAssessmentReport {
  riskTier: 'Tier A' | 'Tier B' | 'Review Required';
  advanceRatePct: number;
  recommendedPayoutUsd: number;
  treasuryReserveUsd: number;
  estimatedEquityHoldDays: number;
  checks: PreAssessmentCheck[];
  assessedAt: string;
  summary: string;
}

export interface PartnerProfile {
  id: string;
  name: string;
  role: string;
  firm: string;
  avatarUrl: string;
  approvalLimitUsd: number;
}

export interface FundingCase {
  id: string;
  orderNumber: string;
  webhookId: string;
  sourceChannel: 'Shopify B2B' | 'Stripe Wholesale' | 'NetSuite ERP' | 'Custom API';
  buyerName: string;
  buyerLocation: string;
  supplierName: string;
  supplierBankRef: string;
  productCategory: string;
  orderPaidUsd: number;
  supplierPayoutUsd: number;
  treasuryBalanceUsd: number;
  netTermsDays: number;
  stage: FundingCaseStage;
  createdAt: string;
  updatedAt: string;
  assignedPartnerId: string;
  approvedByPartnerId?: string;
  approvedAt?: string;
  supplierPaidAt?: string;
  baseTxHash?: string;
  payoutRef?: string;
  preAssessment: PreAssessmentReport;
  allocations: StockAllocation[];
  notes?: string;
}

export interface WebhookEvent {
  id: string;
  eventType: 'wholesale.order.paid' | 'case.pre_assessed' | 'partner.approved' | 'base.stock.minted' | 'supplier.payout.sent';
  caseId: string;
  orderNumber: string;
  source: string;
  signatureVerified: boolean;
  httpStatus: number;
  timestamp: string;
  payload: Record<string, unknown>;
}

export interface LedgerEntry {
  id: string;
  timestamp: string;
  caseId: string;
  orderNumber: string;
  type: 'supplier_payout' | 'base_stock_mint' | 'base_rebalance' | 'case_settlement';
  counterparty: string;
  assetLabel: string;
  amountUsd: number;
  sharesDelta?: number;
  baseTxHash?: string;
  rail: 'Base Mainnet (L2)' | 'FedNow / ACH Instant' | 'SEPA Instant';
  status: 'Confirmed' | 'Disbursed' | 'Settled';
}

export interface TreasuryChartPoint {
  dateLabel: string;
  baseStocksUsd: number;
  stablecoinBaselineUsd: number;
}
