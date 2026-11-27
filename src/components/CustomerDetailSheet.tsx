import React from 'react';
import { CheckCircle2, MessageCircle, Mic, X } from 'lucide-react';
import type { Customer } from '../types/ledger.ts';
import { formatINR, formatTimeShort } from '../utils/formatters.ts';

interface CustomerDetailSheetProps {
  customer: Customer;
  onClose: () => void;
  onMarkPaid: (customerId: string) => void;
}

export const CustomerDetailSheet: React.FC<CustomerDetailSheetProps> = ({
  customer,
  onClose,
  onMarkPaid,
}) => {
  const firstName = customer.name.split(' ')[0];
  const waMessage = `Namaste ${firstName} ji, aapka ₹${customer.balance} udhaar baaki hai. Kripya UPI se payment karein.`;
  const waUrl = `https://wa.me/${
    customer.phone ? `91${customer.phone.replace(/\D/g, '')}` : ''
  }?text=${encodeURIComponent(waMessage)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/35 p-0 sm:p-4">
      <div className="w-full max-w-[440px] bg-[#F7F6F2] rounded-t-[16px] sm:rounded-[14px] border border-[#E5E2DC] max-h-[85vh] flex flex-col overflow-hidden shadow-xl">
        <div className="bg-white px-4 py-3.5 border-b border-[#E5E2DC] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#14181F]">{customer.name}</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-[#5C6470]">Current Balance:</span>
              <span
                className={`font-mono-tabular text-xs font-bold ${
                  customer.balance > 0 ? 'text-[#C23B22]' : 'text-[#0D7A4E]'
                }`}
              >
                {customer.balance > 0 ? formatINR(customer.balance) : 'Settled (₹0)'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer history"
            className="p-1.5 rounded-lg text-[#5C6470] hover:bg-[#F7F6F2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {customer.balance > 0 && (
          <div className="px-4 py-2.5 bg-white border-b border-[#E5E2DC] flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onMarkPaid(customer.id);
                onClose();
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold bg-[#0D7A4E] hover:bg-[#0B6641] text-white rounded-lg cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Mark Paid ({formatINR(customer.balance)})
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F7F6F2] hover:bg-[#ECEAE4] text-[#14181F] border border-[#E5E2DC] rounded-lg"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#0D7A4E]" />
              WhatsApp
            </a>
          </div>
        )}

        <div className="p-3.5 space-y-2.5 overflow-y-auto">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#5C6470] px-0.5">
            Voice-to-Ledger History ({customer.transactions.length})
          </div>
          {customer.transactions.map((tx) => {
            const isPayment = tx.type === 'payment';
            return (
              <div
                key={tx.id}
                className="bg-white border border-[#E5E2DC] rounded-[10px] p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#14181F]">
                      {isPayment
                        ? `Payment (${(tx.paymentMethod ?? 'cash').toUpperCase()})`
                        : tx.items.length > 0
                        ? tx.items.join(', ')
                        : 'Udhaar Entry'}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-[#5C6470] mt-0.5">
                      {new Date(tx.timestamp).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}{' '}
                      · {formatTimeShort(tx.timestamp)}
                    </div>
                  </div>
                  <div
                    className={`font-mono-tabular text-sm font-bold ${
                      isPayment ? 'text-[#0D7A4E]' : 'text-[#C23B22]'
                    }`}
                  >
                    {isPayment ? '-' : '+'}
                    {formatINR(tx.amount)}
                  </div>
                </div>

                <div className="mt-2 pt-2 border-t border-[#E5E2DC]/60 flex items-start gap-1.5 text-[11px] text-[#5C6470]">
                  <Mic className="w-3 h-3 text-[#0D7A4E] shrink-0 mt-0.5" />
                  <span className="italic">"{tx.rawTranscript}"</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
