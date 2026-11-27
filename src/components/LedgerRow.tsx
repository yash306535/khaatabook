import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { Customer } from '../types/ledger.ts';
import { formatINR, formatRelativeTime, getInitials } from '../utils/formatters.ts';

interface LedgerRowProps {
  customer: Customer;
  isHighlighted: boolean;
  onSelect: (customer: Customer) => void;
}

export const LedgerRow: React.FC<LedgerRowProps> = ({
  customer,
  isHighlighted,
  onSelect,
}) => {
  const latestTx = customer.transactions[0];
  const isDue = customer.balance > 0;

  const summaryText = latestTx
    ? latestTx.items.length > 0
      ? latestTx.items.slice(0, 2).join(', ') +
        (latestTx.items.length > 2 ? ` +${latestTx.items.length - 2}` : '')
      : latestTx.type === 'payment'
      ? `Paid via ${(latestTx.paymentMethod ?? 'cash').toUpperCase()}`
      : 'Udhaar entry'
    : 'No entries yet';

  return (
    <button
      type="button"
      onClick={() => onSelect(customer)}
      className={`w-full text-left flex items-center justify-between gap-3 px-3.5 py-3 rounded-[10px] border border-[#E5E2DC] transition-colors cursor-pointer hover:border-[#D3CFC6] active:scale-[0.995] ${
        isHighlighted ? 'animate-row-highlight border-[#0D7A4E]/40' : 'bg-white'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-10 h-10 rounded-[10px] flex items-center justify-center text-xs font-bold shrink-0 border ${
            isDue
              ? 'bg-[#C23B22]/8 text-[#C23B22] border-[#C23B22]/15'
              : 'bg-[#0D7A4E]/8 text-[#0D7A4E] border-[#0D7A4E]/15'
          }`}
        >
          {getInitials(customer.name)}
        </div>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-[#14181F] truncate">
            {customer.name}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-[#5C6470] truncate mt-0.5">
            <span className="truncate">{summaryText}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular shrink-0 text-[11px]">
              {formatRelativeTime(customer.lastUpdated)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isDue ? (
          <div className="text-right">
            <div className="font-mono-tabular text-[15px] font-bold text-[#C23B22]">
              {formatINR(customer.balance)}
            </div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#C23B22]/75">
              Due
            </div>
          </div>
        ) : (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[#0D7A4E]/10 text-[#0D7A4E] border border-[#0D7A4E]/20">
            Settled
          </span>
        )}
        <ChevronRight className="w-4 h-4 text-[#5C6470]/60" />
      </div>
    </button>
  );
};
