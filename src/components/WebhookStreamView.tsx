import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Webhook } from 'lucide-react';
import { WebhookEvent } from '../types/astrophi';
import { formatShortDate } from '../utils/format';
import { AstrophiButton, AstrophiPanel } from './ui/AstrophiSystem';

interface WebhookStreamViewProps {
  webhooks: WebhookEvent[];
  onInspectCase: (caseId: string) => void;
  onOpenWebhookModal: () => void;
}

export const WebhookStreamView: React.FC<WebhookStreamViewProps> = ({
  webhooks,
  onInspectCase,
  onOpenWebhookModal,
}) => {
  const [selectedId, setSelectedId] = useState<string>(webhooks[0]?.id ?? '');
  const selectedEvent = webhooks.find((w) => w.id === selectedId) ?? webhooks[0] ?? null;

  return (
    <div className="space-y-5">
      <AstrophiPanel className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl text-[#12141a]">
            Wholesale Order Payment Webhooks
          </h2>
          <p className="text-xs text-[#12141a]/60 mt-0.5">
            Signed inbound events from Shopify B2B, Stripe Wholesale, and NetSuite ERP automatically open funding cases
          </p>
        </div>
        <AstrophiButton variant="ink" onClick={onOpenWebhookModal}>
          <Webhook className="w-3.5 h-3.5" />
          Fire Order Paid Webhook
        </AstrophiButton>
      </AstrophiPanel>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <AstrophiPanel className="xl:col-span-5 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#12141a]/10 bg-[#faf7f2] text-xs font-semibold text-[#12141a]/70">
            Recent deliveries ({webhooks.length})
          </div>
          <div className="divide-y divide-[#12141a]/8">
            {webhooks.map((evt) => {
              const active = selectedEvent?.id === evt.id;
              return (
                <button
                  key={evt.id}
                  type="button"
                  onClick={() => setSelectedId(evt.id)}
                  className={`w-full text-left px-5 py-3.5 transition-colors block cursor-pointer ${
                    active ? 'bg-[#ece8ff]/55' : 'hover:bg-[#faf7f2]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#12141a]">
                      {evt.eventType}
                    </span>
                    <span className="font-mono text-xs text-emerald-700 font-semibold">
                      HTTP {evt.httpStatus}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#12141a]/60">
                    <span>
                      {evt.source} · {evt.caseId}
                    </span>
                    <span className="font-mono">{formatShortDate(evt.timestamp)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </AstrophiPanel>

        <AstrophiPanel className="xl:col-span-7 p-6">
          {!selectedEvent ? (
            <div className="py-12 text-center text-sm text-[#12141a]/60">
              No webhook events logged yet.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[#12141a]/10">
                <div>
                  <div className="font-mono text-xs text-[#12141a]/55">
                    {selectedEvent.id} · {formatShortDate(selectedEvent.timestamp)}
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#12141a] mt-1">
                    {selectedEvent.eventType}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-[#12141a]/70 mt-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>HMAC-SHA256 signature verified</span>
                    <span className="text-[#12141a]/25" aria-hidden="true">·</span>
                    <span>Source: {selectedEvent.source}</span>
                  </div>
                </div>

                <AstrophiButton
                  variant="outline"
                  size="sm"
                  onClick={() => onInspectCase(selectedEvent.caseId)}
                >
                  Open Case {selectedEvent.caseId}
                  <ArrowRight className="w-3.5 h-3.5" />
                </AstrophiButton>
              </div>

              <div>
                <div className="text-xs font-medium text-[#12141a]/60 mb-2">
                  Verified JSON Payload
                </div>
                <pre className="p-4 bg-[#12141a] text-[#fcfaf6] rounded-2xl text-xs font-mono overflow-x-auto leading-relaxed">
                  {JSON.stringify(selectedEvent.payload, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </AstrophiPanel>
      </div>
    </div>
  );
};
