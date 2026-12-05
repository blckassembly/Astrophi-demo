import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { LedgerEntry } from '../types/astrophi';
import { downloadLedgerCsv, formatShortDate, formatUsd, shortenHash } from '../utils/format';
import {
  AstrophiButton,
  AstrophiPanel,
  AstrophiSegmentedTabs,
} from './ui/AstrophiSystem';

interface LedgerViewProps {
  entries: LedgerEntry[];
  onInspectCase: (caseId: string) => void;
}

type LedgerFilter = 'all' | 'base_stock_mint' | 'supplier_payout' | 'other';

export const LedgerView: React.FC<LedgerViewProps> = ({ entries, onInspectCase }) => {
  const [filter, setFilter] = useState<LedgerFilter>('all');
  const [query, setQuery] = useState('');

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'other'
            ? e.type === 'base_rebalance' || e.type === 'case_settlement'
            : e.type === filter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        e.id.toLowerCase().includes(q) ||
        e.caseId.toLowerCase().includes(q) ||
        e.counterparty.toLowerCase().includes(q) ||
        e.assetLabel.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [entries, filter, query]);

  const formatTypeLabel = (type: LedgerEntry['type']) => {
    switch (type) {
      case 'base_stock_mint':
        return 'Base Stock Allocation';
      case 'supplier_payout':
        return 'Supplier Payout';
      case 'base_rebalance':
        return 'Base Equity Rebalance';
      case 'case_settlement':
        return 'Case Settlement';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <AstrophiSegmentedTabs
          items={[
            { key: 'all', label: `All Entries (${entries.length})` },
            {
              key: 'base_stock_mint',
              label: `Base Stock Mints (${entries.filter((e) => e.type === 'base_stock_mint').length})`,
            },
            {
              key: 'supplier_payout',
              label: `Supplier Payouts (${entries.filter((e) => e.type === 'supplier_payout').length})`,
            },
            {
              key: 'other',
              label: `Rebalances & Settlements (${entries.filter((e) => e.type === 'base_rebalance' || e.type === 'case_settlement').length})`,
            },
          ]}
          activeKey={filter}
          onChange={setFilter}
        />

        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-64">
            <Search className="w-4 h-4 text-[#12141a]/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ledger..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-[#12141a]/15 rounded-full text-[#12141a] placeholder:text-[#12141a]/40 focus:outline-none focus:border-[#6c4dff]"
            />
          </div>
          <AstrophiButton variant="outline" onClick={() => downloadLedgerCsv(filteredEntries)}>
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </AstrophiButton>
        </div>
      </div>

      <AstrophiPanel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#12141a]/10 bg-[#faf7f2] text-[11px] font-semibold text-[#12141a]/60">
                <th className="py-2.5 px-6 whitespace-nowrap">Timestamp / ID</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Type</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Counterparty</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Asset / Basket</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Rail</th>
                <th className="py-2.5 px-4 whitespace-nowrap text-right">Amount</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Base Tx Hash</th>
                <th className="py-2.5 px-6 whitespace-nowrap text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#12141a]/8 text-sm">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-[#12141a]/60">
                    No settlement ledger entries match your search.
                  </td>
                </tr>
              ) : (
                filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#faf7f2] transition-colors">
                    <td className="py-3.5 px-6 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-[#12141a]">{entry.id}</div>
                      <div className="font-mono text-[11px] text-[#12141a]/55">
                        {formatShortDate(entry.timestamp)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="text-xs font-semibold text-[#12141a]">
                        {formatTypeLabel(entry.type)}
                      </div>
                      {entry.caseId !== 'TREASURY' ? (
                        <button
                          type="button"
                          onClick={() => onInspectCase(entry.caseId)}
                          className="font-mono text-[11px] text-[#6c4dff] hover:underline cursor-pointer"
                        >
                          {entry.caseId} · {entry.orderNumber}
                        </button>
                      ) : (
                        <span className="font-mono text-[11px] text-[#12141a]/55">Treasury Vault</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#12141a]/80">{entry.counterparty}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#12141a]/75 whitespace-nowrap">
                      {entry.assetLabel}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#12141a]/65 whitespace-nowrap">
                      {entry.rail}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#12141a] whitespace-nowrap">
                      {formatUsd(entry.amountUsd)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#12141a]/55 whitespace-nowrap">
                      {shortenHash(entry.baseTxHash)}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <span className="text-xs font-semibold text-emerald-700">{entry.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </AstrophiPanel>
    </div>
  );
};
