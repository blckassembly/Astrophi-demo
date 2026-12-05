import React, { useMemo, useState } from 'react';
import { Webhook, X } from 'lucide-react';
import { ORDER_PRESETS } from '../data/initialData';
import { FundingCase, StockSymbol, TokenizedStock } from '../types/astrophi';
import { formatUsd } from '../utils/format';
import { AstrophiButton } from './ui/AstrophiSystem';

interface WebhookModalProps {
  isOpen: boolean;
  stocks: TokenizedStock[];
  onClose: () => void;
  onTriggerOrderPaid: (payload: {
    buyerName: string;
    buyerLocation: string;
    supplierName: string;
    supplierBankRef: string;
    productCategory: string;
    sourceChannel: FundingCase['sourceChannel'];
    orderPaidUsd: number;
    netTermsDays: number;
    basket: { symbol: StockSymbol; weightPct: number }[];
  }) => void;
}

export const WebhookModal: React.FC<WebhookModalProps> = ({
  isOpen,
  stocks,
  onClose,
  onTriggerOrderPaid,
}) => {
  const [presetId, setPresetId] = useState<string>(ORDER_PRESETS[0].id);
  const [buyerName, setBuyerName] = useState(ORDER_PRESETS[0].buyerName);
  const [buyerLocation, setBuyerLocation] = useState(ORDER_PRESETS[0].buyerLocation);
  const [supplierName, setSupplierName] = useState(ORDER_PRESETS[0].supplierName);
  const [productCategory, setProductCategory] = useState(ORDER_PRESETS[0].productCategory);
  const [sourceChannel, setSourceChannel] = useState<FundingCase['sourceChannel']>(
    ORDER_PRESETS[0].sourceChannel
  );
  const [orderPaidUsd, setOrderPaidUsd] = useState<number>(ORDER_PRESETS[0].orderPaidUsd);
  const [netTermsDays, setNetTermsDays] = useState<number>(ORDER_PRESETS[0].netTermsDays);
  const [primaryStock, setPrimaryStock] = useState<StockSymbol>('bSPY');
  const [secondaryStock, setSecondaryStock] = useState<StockSymbol>('bNVDA');

  const previewJson = useMemo(() => {
    const basket =
      primaryStock === secondaryStock
        ? [`${primaryStock}:100%`]
        : [`${primaryStock}:60%`, `${secondaryStock}:40%`];
    return JSON.stringify(
      {
        event: 'wholesale.order.paid',
        source: sourceChannel,
        buyer: buyerName,
        supplier: supplierName,
        amount_usd: orderPaidUsd,
        net_terms_days: netTermsDays,
        treasury_rail: 'base_tokenized_stocks',
        chain_id: 8453,
        target_basket: basket,
      },
      null,
      2
    );
  }, [buyerName, supplierName, orderPaidUsd, netTermsDays, sourceChannel, primaryStock, secondaryStock]);

  if (!isOpen) return null;

  const applyPreset = (id: string) => {
    setPresetId(id);
    const preset = ORDER_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setBuyerName(preset.buyerName);
    setBuyerLocation(preset.buyerLocation);
    setSupplierName(preset.supplierName);
    setProductCategory(preset.productCategory);
    setSourceChannel(preset.sourceChannel);
    setOrderPaidUsd(preset.orderPaidUsd);
    setNetTermsDays(preset.netTermsDays);
    setPrimaryStock(preset.defaultBasket[0]?.symbol ?? 'bSPY');
    setSecondaryStock(preset.defaultBasket[1]?.symbol ?? 'bAAPL');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const basket: { symbol: StockSymbol; weightPct: number }[] =
      primaryStock === secondaryStock
        ? [{ symbol: primaryStock, weightPct: 100 }]
        : [
            { symbol: primaryStock, weightPct: 60 },
            { symbol: secondaryStock, weightPct: 40 },
          ];
    onTriggerOrderPaid({
      buyerName: buyerName.trim() || 'Wholesale Buyer LLC',
      buyerLocation: buyerLocation.trim() || 'New York, NY',
      supplierName: supplierName.trim() || 'Global Manufacturing Co.',
      supplierBankRef: `WIRE-${Math.floor(1000 + Math.random() * 9000)}`,
      productCategory: productCategory.trim() || 'Commercial Wholesale Inventory',
      sourceChannel,
      orderPaidUsd: Math.max(5000, Number(orderPaidUsd) || 50000),
      netTermsDays,
      basket,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#12141a]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="webhook-modal-title"
    >
      <div className="bg-[#fcfaf6] border border-[#12141a]/15 rounded-[28px] max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-5 border-b border-[#12141a]/10 flex items-center justify-between bg-white rounded-t-[28px]">
          <div>
            <h2 id="webhook-modal-title" className="font-serif text-xl text-[#12141a]">
              Fire Wholesale Order Paid Webhook
            </h2>
            <p className="text-xs text-[#12141a]/60 mt-0.5">
              Opens a live funding case, runs automated pre-assessment, and queues for partner sign-off
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#12141a]/50 hover:text-[#12141a] rounded-full hover:bg-[#faf7f2] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-[#12141a]/70 mb-2">
              Load wholesale order preset
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {ORDER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`text-left px-3.5 py-2.5 rounded-2xl border text-xs transition-colors cursor-pointer ${
                    presetId === preset.id
                      ? 'border-[#6c4dff] bg-[#ece8ff] text-[#12141a] font-semibold'
                      : 'border-[#12141a]/10 bg-white text-[#12141a]/70 hover:bg-[#faf7f2]'
                  }`}
                >
                  <div className="truncate font-semibold text-[#12141a]">{preset.buyerName}</div>
                  <div className="font-mono text-[11px] text-[#12141a]/60 mt-0.5">
                    {formatUsd(preset.orderPaidUsd)} · {preset.sourceChannel}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="wh-buyer" className="block text-xs font-medium text-[#12141a]/70 mb-1">
                Wholesale Buyer
              </label>
              <input
                id="wh-buyer"
                type="text"
                required
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
              />
            </div>

            <div>
              <label htmlFor="wh-supplier" className="block text-xs font-medium text-[#12141a]/70 mb-1">
                Supplier to Pay
              </label>
              <input
                id="wh-supplier"
                type="text"
                required
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
              />
            </div>

            <div>
              <label htmlFor="wh-amount" className="block text-xs font-medium text-[#12141a]/70 mb-1">
                Order Paid Amount (USD)
              </label>
              <input
                id="wh-amount"
                type="number"
                min={5000}
                step={500}
                required
                value={orderPaidUsd}
                onChange={(e) => setOrderPaidUsd(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm bg-white font-mono tabular-nums border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
              />
            </div>

            <div>
              <label htmlFor="wh-channel" className="block text-xs font-medium text-[#12141a]/70 mb-1">
                Webhook Source Channel
              </label>
              <select
                id="wh-channel"
                value={sourceChannel}
                onChange={(e) => setSourceChannel(e.target.value as FundingCase['sourceChannel'])}
                className="w-full px-3.5 py-2 text-sm bg-white border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
              >
                <option value="Shopify B2B">Shopify B2B</option>
                <option value="Stripe Wholesale">Stripe Wholesale</option>
                <option value="NetSuite ERP">NetSuite ERP</option>
                <option value="Custom API">Custom API</option>
              </select>
            </div>

            <div>
              <label htmlFor="wh-stock1" className="block text-xs font-medium text-[#12141a]/70 mb-1">
                Primary Base Tokenized Stock (60%)
              </label>
              <select
                id="wh-stock1"
                value={primaryStock}
                onChange={(e) => setPrimaryStock(e.target.value as StockSymbol)}
                className="w-full px-3.5 py-2 text-sm bg-white font-mono border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
              >
                {stocks.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} — {s.name} ({formatUsd(s.priceUsd, 2)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="wh-stock2" className="block text-xs font-medium text-[#12141a]/70 mb-1">
                Secondary Base Tokenized Stock (40%)
              </label>
              <select
                id="wh-stock2"
                value={secondaryStock}
                onChange={(e) => setSecondaryStock(e.target.value as StockSymbol)}
                className="w-full px-3.5 py-2 text-sm bg-white font-mono border border-[#12141a]/15 rounded-xl focus:outline-none focus:border-[#6c4dff]"
              >
                {stocks.map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} — {s.name} ({formatUsd(s.priceUsd, 2)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs text-[#12141a]/60 mb-1.5">
              <span>Signed POST /webhooks/wholesale/order-paid</span>
              <span className="font-mono">HMAC-SHA256</span>
            </div>
            <pre className="p-4 bg-[#12141a] text-[#fcfaf6] rounded-2xl text-xs font-mono overflow-x-auto leading-relaxed">
              {previewJson}
            </pre>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#12141a]/10">
            <AstrophiButton type="button" variant="outline" onClick={onClose}>
              Cancel
            </AstrophiButton>
            <AstrophiButton type="submit" variant="ink">
              <Webhook className="w-3.5 h-3.5" />
              Trigger Order Paid Webhook
            </AstrophiButton>
          </div>
        </form>
      </div>
    </div>
  );
};
