import { FundingCaseStage, LedgerEntry } from '../types/astrophi';

export function formatUsd(amount: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

export function formatCompactUsd(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `$${(amount / 1_000).toFixed(1)}K`;
  }
  return formatUsd(amount, 0);
}

export function formatPct(value: number, showPlus = true): string {
  const prefix = showPlus && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(2)}%`;
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatStageLabel(stage: FundingCaseStage): string {
  switch (stage) {
    case 'webhook_received':
      return 'Webhook Received';
    case 'pre_assessed':
      return 'Pre-Assessed';
    case 'awaiting_partner':
      return 'Awaiting Partner';
    case 'supplier_paid':
      return 'Supplier Paid · Held on Base';
    case 'settled':
      return 'Settled';
    case 'declined':
      return 'Declined';
  }
}

export function getStageTextClass(stage: FundingCaseStage): string {
  switch (stage) {
    case 'webhook_received':
      return 'text-slate-700';
    case 'pre_assessed':
      return 'text-[#6c4dff]';
    case 'awaiting_partner':
      return 'text-amber-700';
    case 'supplier_paid':
      return 'text-emerald-700';
    case 'settled':
      return 'text-slate-600';
    case 'declined':
      return 'text-rose-700';
  }
}

export function generateBaseTxHash(): string {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 40; i++) {
    hash += chars[Math.floor(Math.random() * chars.length)];
  }
  return hash;
}

export function shortenHash(hash?: string): string {
  if (!hash) return '—';
  if (hash.length <= 14) return hash;
  return `${hash.slice(0, 8)}...${hash.slice(-6)}`;
}

export function downloadLedgerCsv(entries: LedgerEntry[]): void {
  const headers = [
    'Entry ID',
    'Timestamp',
    'Case ID',
    'Order Number',
    'Type',
    'Counterparty',
    'Asset',
    'Amount (USD)',
    'Rail',
    'Status',
    'Base Tx Hash',
  ];
  const rows = entries.map((e) => [
    e.id,
    e.timestamp,
    e.caseId,
    e.orderNumber,
    e.type,
    `"${e.counterparty.replace(/"/g, '""')}"`,
    `"${e.assetLabel.replace(/"/g, '""')}"`,
    e.amountUsd.toFixed(2),
    e.rail,
    e.status,
    e.baseTxHash ?? '',
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `astrophi-base-ledger-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
